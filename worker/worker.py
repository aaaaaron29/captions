"""Captions worker: picks up uploaded audio from the site, transcribes it on the GPU, sends back an SRT.

Config lives in worker/.env next to this file:
    CAPTION_DROP_URL=https://your-app.vercel.app
    WORKER_TOKEN=...
"""
import gc
import glob
import json
import logging
import logging.handlers
import os
import site
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
POLL_SECONDS = 15
IDLE_UNLOAD_SECONDS = 10 * 60  # free the GPU for games when nothing has come in for a while
MODEL = os.environ.get("WHISPER_MODEL", "large-v3")

log = logging.getLogger("worker")


def setup_logging():
    log.setLevel(logging.INFO)
    fmt = logging.Formatter("%(asctime)s %(levelname)s %(message)s")
    fh = logging.handlers.RotatingFileHandler(HERE / "worker.log", maxBytes=1_000_000, backupCount=2, encoding="utf-8")
    fh.setFormatter(fmt)
    log.addHandler(fh)
    if sys.stdout:  # pythonw has no console
        sh = logging.StreamHandler(sys.stdout)
        sh.setFormatter(fmt)
        log.addHandler(sh)


def load_env():
    env = HERE / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))
    base = os.environ.get("CAPTION_DROP_URL", "").rstrip("/")
    token = os.environ.get("WORKER_TOKEN", "")
    if not base or not token:
        sys.exit("Set CAPTION_DROP_URL and WORKER_TOKEN in worker/.env")
    return base, token


def add_cuda_dlls():
    # pip-installed cuBLAS/cuDNN live in site-packages/nvidia/*/bin; Windows needs them on the DLL path
    for sp in site.getsitepackages():
        for d in glob.glob(os.path.join(sp, "nvidia", "*", "bin")):
            os.add_dll_directory(d)
            os.environ["PATH"] = d + os.pathsep + os.environ["PATH"]


class Api:
    def __init__(self, base, token):
        self.base, self.token = base, token

    def post(self, action, body=None):
        data = json.dumps(body or {}).encode()
        req = urllib.request.Request(
            f"{self.base}/api/worker/{action}",
            data=data,
            method="POST",
            headers={"authorization": f"Bearer {self.token}", "content-type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if r.status == 200 and raw else None

    def try_post(self, action, body=None, attempts=1):
        """Best effort: progress updates may drop, the final result retries."""
        for i in range(attempts):
            try:
                self.post(action, body)
                return True
            except Exception as e:
                log.warning("%s failed (%s), attempt %d/%d", action, e, i + 1, attempts)
                if i + 1 < attempts:
                    time.sleep(min(60, 5 * 2 ** i))
        return False


class Transcriber:
    def __init__(self):
        self.model = None
        self.last_used = 0.0

    def get(self):
        if self.model is None:
            from faster_whisper import WhisperModel
            try:
                self.model = WhisperModel(MODEL, device="cuda", compute_type="float16")
                log.info("loaded %s on GPU", MODEL)
            except Exception as e:  # no usable GPU: slower, but still works
                log.warning("GPU unavailable (%s); using CPU with medium model", e)
                self.model = WhisperModel("medium", device="cpu", compute_type="int8")
        self.last_used = time.time()
        return self.model

    def maybe_unload(self):
        if self.model is not None and time.time() - self.last_used > IDLE_UNLOAD_SECONDS:
            self.model = None
            gc.collect()
            log.info("unloaded model after idle")


def download(url, dest):
    with urllib.request.urlopen(url, timeout=120) as r, open(dest, "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)


def process(api, transcriber, job):
    from captions import chunk, to_srt

    log.info("job %s: %s", job["id"], job["name"])
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "audio")
        download(job["mediaUrl"], path)
        model = transcriber.get()
        segments, info = model.transcribe(path, language="en", vad_filter=True, word_timestamps=True, beam_size=5)
        duration = info.duration or 0
        words, last_report = [], 0.0
        for seg in segments:
            words.extend(seg.words or [])
            if time.time() - last_report > 4 and duration:
                last_report = time.time()
                api.try_post("progress", {"id": job["id"], "progress": seg.end / duration * 100, "durationSec": duration})
        transcriber.last_used = time.time()
        caps = chunk(words)
        if not caps:
            raise RuntimeError("No speech found in this file.")
        if api.try_post("complete", {"id": job["id"], "srt": to_srt(caps), "captions": len(caps), "durationSec": duration}, attempts=6) is False:
            raise RuntimeError("Could not send the captions back to the site.")
        log.info("job %s done: %d captions", job["id"], len(caps))


def main():
    setup_logging()
    base, token = load_env()
    add_cuda_dlls()
    sys.path.insert(0, str(HERE))
    api, transcriber = Api(base, token), Transcriber()
    log.info("worker started for %s", base)

    reset_done = False
    while True:
        try:
            if not reset_done:
                r = api.post("reset")
                log.info("requeued %s interrupted job(s)", (r or {}).get("requeued", 0))
                reset_done = True
            job = api.post("claim")
            if job:
                try:
                    process(api, transcriber, job)
                except Exception as e:
                    log.exception("job %s failed", job["id"])
                    msg = str(e) or e.__class__.__name__
                    if "Invalid data" in msg or "could not" in msg.lower():
                        msg = "This file could not be read as audio."
                    api.post("fail", {"id": job["id"], "error": msg})
                continue  # look for the next job straight away
            transcriber.maybe_unload()
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            log.warning("site unreachable: %s", e)
            time.sleep(30)
            continue
        except Exception:
            log.exception("unexpected error")
            time.sleep(30)
            continue
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
