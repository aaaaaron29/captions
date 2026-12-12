"use client";

import { upload } from "@vercel/blob/client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Job, JobsResponse } from "@/lib/types";
import { CopyIcon, DownloadIcon, LockIcon, RetryIcon, Ribbon, UploadIcon } from "./icons";
import { baseName, clock, parseSrt, plainText, type Caption } from "./srt";
import s from "./caption-drop.module.css";

const PASS_KEY = "captions:passcode";
const MAX_BYTES = 500 * 1024 * 1024;
const AUDIO_EXT = /\.(mp3|wav|m4a|aac|flac|ogg|opus|wma|aiff?)$/i;

interface Upload {
  key: string;
  name: string;
  loaded: number;
  total: number;
  error: string | null;
}

type View = "transcripts" | "import";

const PASS_EVENT = "captions:passcode";
const readPass = () => localStorage.getItem(PASS_KEY);
function writePass(value: string | null) {
  if (value) localStorage.setItem(PASS_KEY, value);
  else localStorage.removeItem(PASS_KEY);
  window.dispatchEvent(new Event(PASS_EVENT));
}
function subscribePass(cb: () => void) {
  window.addEventListener(PASS_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PASS_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export default function CaptionDrop({ workerLabel }: { workerLabel: string }) {
  // undefined while rendering on the server, then the saved passcode (or null) in the browser
  const passcode = useSyncExternalStore(subscribePass, readPass, () => undefined);

  if (passcode === undefined) return <div className={s.cover} />;
  if (!passcode) return <Gate onUnlock={(p) => writePass(p)} />;
  return <Workspace passcode={passcode} workerLabel={workerLabel} onLocked={() => writePass(null)} />;
}

/* ───────────────────────── passcode cover ───────────────────────── */

function Gate({ onUnlock }: { onUnlock: (p: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/jobs", { headers: { "x-passcode": value.trim() } });
      if (r.status === 401) setError("That passcode isn't right. Check with Aaron.");
      else if (!r.ok) setError("The site couldn't be reached. Try again in a moment.");
      else onUnlock(value.trim());
    } catch {
      setError("The site couldn't be reached. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={s.cover}>
      <form className={s.coverPanel} onSubmit={submit}>
        <h1 className={s.coverTitle}>Captions</h1>
        <p className={s.coverSub}>Voiceover in, captions out.</p>
        <label className={s.coverLabel} htmlFor="passcode">
          Passcode
        </label>
        <div className={s.coverRow}>
          <input
            id="passcode"
            className={s.coverInput}
            type="password"
            autoComplete="current-password"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? "pass-error" : undefined}
          />
          <button className={s.coverButton} disabled={busy || !value.trim()}>
            <LockIcon size={17} />
            {busy ? "Checking" : "Open"}
          </button>
        </div>
        {error && (
          <p id="pass-error" className={s.coverError} role="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}

/* ───────────────────────── workspace ───────────────────────── */

function Workspace({
  passcode,
  workerLabel,
  onLocked,
}: {
  passcode: string;
  workerLabel: string;
  onLocked: () => void;
}) {
  const [data, setData] = useState<JobsResponse | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<View>("transcripts");
  const headers = useMemo(() => ({ "x-passcode": passcode }), [passcode]);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/jobs", { headers, cache: "no-store" });
      if (r.status === 401) return onLocked();
      if (!r.ok) throw new Error();
      const next = (await r.json()) as JobsResponse;
      setData(next);
      setLoadError(false);
      setSelected((cur) => (cur && next.jobs.some((j) => j.id === cur) ? cur : next.jobs[0]?.id ?? null));
    } catch {
      setLoadError(true);
    }
  }, [headers, onLocked]);

  const busy =
    uploads.some((u) => !u.error) ||
    !!data?.jobs.some((j) => j.status === "queued" || j.status === "transcribing");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = (delay: number) => {
      timer = setTimeout(async () => {
        if (!document.hidden) await refresh();
        tick(busy ? 4000 : 20000);
      }, delay);
    };
    tick(0);
    const onVisible = () => !document.hidden && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, busy]);

  async function startUpload(file: File) {
    const key = `${Date.now()}-${file.name}`;
    const patch = (p: Partial<Upload>) => setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...p } : u)));
    setUploads((list) => [{ key, name: file.name, loaded: 0, total: file.size, error: null }, ...list]);
    setView("transcripts");

    const problem = checkFile(file);
    if (problem) return patch({ error: problem });

    try {
      const durationSec = await audioDuration(file);
      const safe = file.name.replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "-") || "audio";
      const blob = await upload(`audio/${safe}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
        clientPayload: JSON.stringify({ passcode }),
        multipart: file.size > 40 * 1024 * 1024,
        onUploadProgress: ({ loaded, total }) => patch({ loaded, total }),
      });
      const r = await fetch("/api/jobs", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ name: file.name, url: blob.url, size: file.size, durationSec }),
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Upload failed.");
      const job = (await r.json()) as Job;
      setUploads((list) => list.filter((u) => u.key !== key));
      setSelected(job.id);
      await refresh();
    } catch (e) {
      const msg = (e as Error).message || "";
      patch({
        error: /passcode/i.test(msg)
          ? "The passcode was rejected. Reload and enter it again."
          : /content type|not allowed/i.test(msg)
            ? "That file type isn't accepted. Export the voiceover as MP3, WAV or M4A."
            : "The upload didn't finish. Check your connection and try again.",
      });
    }
  }

  const jobs = data?.jobs ?? [];
  const current = jobs.find((j) => j.id === selected) ?? null;

  return (
    <div className={s.shell}>
      <Rail view={view} setView={setView} worker={data?.worker} workerLabel={workerLabel} loadError={loadError} />

      <main className={s.main} id="main">
        {view === "import" ? (
          <ImportGuide />
        ) : (
          <>
            <header className={s.head}>
              <h1 className={s.title}>Turn a voiceover into captions</h1>
              <p className={s.lede}>Drop the audio file. Captions are usually ready a minute or two after it uploads.</p>
            </header>
            <DropZone onFiles={(files) => files.forEach(startUpload)} />
            <Recent
              className={s.recentInline}
              jobs={jobs}
              uploads={uploads}
              selected={selected}
              onSelect={(id) => {
                setSelected(id);
                requestAnimationFrame(() => document.getElementById("transcript")?.scrollIntoView({ behavior: "smooth" }));
              }}
              onDismissUpload={(key) => setUploads((l) => l.filter((u) => u.key !== key))}
              loaded={!!data}
              online={!!data?.worker.online}
            />
            <Transcript
              key={current?.id ?? "none"}
              job={current}
              queue={data?.queue ?? []}
              workerOnline={!!data?.worker.online}
              running={jobs.find((j) => j.status === "transcribing") ?? null}
              workerLabel={workerLabel}
              headers={headers}
              hasJobs={jobs.length > 0}
              onChanged={refresh}
            />
          </>
        )}
      </main>

      <aside className={s.aside} aria-label="Recent transcripts">
        <Recent
          jobs={jobs}
          uploads={uploads}
          selected={selected}
          onSelect={(id) => {
            setSelected(id);
            setView("transcripts");
          }}
          onDismissUpload={(key) => setUploads((l) => l.filter((u) => u.key !== key))}
          loaded={!!data}
          online={!!data?.worker.online}
        />
      </aside>
    </div>
  );
}

function checkFile(file: File) {
  const looksAudio = file.type.startsWith("audio/") || AUDIO_EXT.test(file.name);
  if (!looksAudio) return "That isn't an audio file. Export the voiceover as MP3, WAV or M4A.";
  if (file.size > MAX_BYTES) return "That file is over 500 MB. Export it as MP3 to make it smaller.";
  if (file.size === 0) return "That file is empty.";
  return null;
}

function audioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    const done = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    const timer = setTimeout(() => done(null), 5000);
    a.preload = "metadata";
    a.onloadedmetadata = () => {
      clearTimeout(timer);
      done(isFinite(a.duration) ? a.duration : null);
    };
    a.onerror = () => {
      clearTimeout(timer);
      done(null);
    };
    a.src = url;
  });
}

/* ───────────────────────── rail ───────────────────────── */

function Rail({
  view,
  setView,
  worker,
  workerLabel,
  loadError,
}: {
  view: View;
  setView: (v: View) => void;
  worker?: JobsResponse["worker"];
  workerLabel: string;
  loadError: boolean;
}) {
  const online = !!worker?.online;
  return (
    <nav className={s.rail} aria-label="Main">
      <div className={s.brand}>
        <span className={s.brandName}>Captions</span>
        <span className={s.brandSub}>Voiceover to captions</span>
      </div>
      <div className={s.nav}>
        <button className={s.navItem} aria-current={view === "transcripts" ? "page" : undefined} onClick={() => setView("transcripts")}>
          Transcripts
        </button>
        <button className={s.navItem} aria-current={view === "import" ? "page" : undefined} onClick={() => setView("import")}>
          Importing into Filmora
        </button>
      </div>
      <div className={s.worker} role="status" aria-live="polite">
        {loadError ? (
          <>
            <span className={s.workerLine}>
              <span className={s.dot} data-state="unknown" />
              Can&apos;t reach the site
            </span>
            <span className={s.workerNote}>Retrying on its own.</span>
          </>
        ) : !worker ? (
          <span className={s.workerLine}>
            <span className={s.dot} data-state="unknown" />
            Checking the transcriber
          </span>
        ) : (
          <>
            <span className={s.workerLine}>
              <span className={s.dot} data-state={online ? "on" : "off"} />
              {online ? "Transcriber on" : "Transcriber off"}
            </span>
            <span className={s.workerNote}>
              {online
                ? `${workerLabel} · checked ${ago(worker.lastSeen)}`
                : `${workerLabel} is off. Uploads wait in line until it's back.`}
            </span>
          </>
        )}
      </div>
    </nav>
  );
}

function ago(ts: number | null) {
  if (!ts) return "a while ago";
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.round(m / 60)} h ago`;
}

/* ───────────────────────── drop zone ───────────────────────── */

function DropZone({ onFiles }: { onFiles: (f: File[]) => void }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div
      className={s.drop}
      data-over={over || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <UploadIcon size={26} className={s.dropIcon} />
      <div className={s.dropText}>
        <strong>{over ? "Let go to upload" : "Drop the voiceover here"}</strong>
        <span>MP3, WAV or M4A, up to 500 MB. Several at once is fine.</span>
      </div>
      <button className={s.btn} onClick={() => input.current?.click()}>
        Choose file
      </button>
      <input
        ref={input}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.flac,.ogg"
        multiple
        hidden
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
    </div>
  );
}

/* ───────────────────────── recent list ───────────────────────── */

function Recent({
  jobs,
  uploads,
  selected,
  onSelect,
  onDismissUpload,
  loaded,
  online,
  className,
}: {
  jobs: Job[];
  uploads: Upload[];
  selected: string | null;
  onSelect: (id: string) => void;
  onDismissUpload: (key: string) => void;
  loaded: boolean;
  online: boolean;
  className?: string;
}) {
  return (
    <section className={`${s.recent} ${className ?? ""}`}>
      <h2 className={s.recentHead}>Recent</h2>
      <ul className={s.tabs}>
        {uploads.map((u) => (
          <li key={u.key} className={s.tab} data-state={u.error ? "failed" : "uploading"}>
            <span className={s.tabName}>{baseName(u.name)}</span>
            <span className={s.tabTime}>{u.error ? "" : `${Math.round((u.loaded / (u.total || 1)) * 100)}%`}</span>
            {u.error ? (
              <span className={s.tabState} data-tone="rubric">
                {u.error}{" "}
                <button className={s.linkBtn} onClick={() => onDismissUpload(u.key)}>
                  Dismiss
                </button>
              </span>
            ) : (
              <span className={s.tabState}>Uploading</span>
            )}
            {!u.error && (
              <span className={s.meter} aria-hidden>
                <i style={{ width: `${(u.loaded / (u.total || 1)) * 100}%` }} />
              </span>
            )}
          </li>
        ))}
        {jobs.map((j) => (
          <li key={j.id}>
            <button
              className={s.tab}
              data-state={j.status}
              aria-current={j.id === selected ? "true" : undefined}
              onClick={() => onSelect(j.id)}
            >
              <span className={s.notch} aria-hidden />
              <span className={s.tabName}>{baseName(j.name)}</span>
              <span className={s.tabTime}>{clock(j.durationSec)}</span>
              <span className={s.tabState} data-tone={j.status === "failed" ? "rubric" : j.status === "done" ? "gilt" : undefined}>
                <Ribbon state={j.status} className={s.tabRibbon} />
                {stateLine(j, online)}
              </span>
              <span className={s.tabDate}>{when(j.createdAt)}</span>
              {j.status === "transcribing" && online && (
                <span className={s.meter} aria-hidden>
                  <i style={{ width: `${j.progress}%` }} />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {loaded && !jobs.length && !uploads.length && <p className={s.recentEmpty}>Nothing yet. Your uploads will be listed here.</p>}
    </section>
  );
}

function stateLine(j: Job, online: boolean) {
  if (j.status === "done") return `Ready · ${j.captions ?? 0} captions`;
  if (j.status === "transcribing") return online ? `Transcribing ${j.progress}%` : "Paused, PC is off";
  if (j.status === "queued") return "In line";
  return "Failed";
}

function when(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === today.toDateString()) return `Today ${time}`;
  if (d.toDateString() === y.toDateString()) return `Yesterday ${time}`;
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

/* ───────────────────────── transcript page ───────────────────────── */

function Transcript({
  job,
  queue,
  workerOnline,
  workerLabel,
  headers,
  hasJobs,
  onChanged,
  running,
}: {
  job: Job | null;
  queue: string[];
  workerOnline: boolean;
  workerLabel: string;
  headers: Record<string, string>;
  hasJobs: boolean;
  onChanged: () => Promise<void> | void;
  running: Job | null;
}) {
  const [srt, setSrt] = useState<string | null>(null);
  const [srtError, setSrtError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);
  const status = job?.status;

  const jobId = job?.id;
  useEffect(() => {
    if (!jobId || status !== "done") return;
    let live = true;
    fetch(`/api/jobs/${jobId}/srt`, { headers })
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => live && setSrt(t))
      .catch(() => live && setSrtError(true));
    return () => {
      live = false;
    };
  }, [jobId, status, headers]);

  const caps: Caption[] = useMemo(() => (srt ? parseSrt(srt) : []), [srt]);

  if (!job) return hasJobs ? null : <EmptyPage />;

  const title = baseName(job.name);
  const progress = status === "done" ? 100 : status === "transcribing" ? job.progress : 0;

  function download() {
    if (!srt) return;
    const url = URL.createObjectURL(new Blob([srt], { type: "application/x-subrip" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${title}.srt` });
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    await navigator.clipboard.writeText(plainText(caps));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function act(method: "DELETE" | "POST", path: string) {
    setWorking(true);
    try {
      await fetch(path, { method, headers });
      await onChanged();
    } finally {
      setWorking(false);
      setConfirming(false);
    }
  }

  const position = queue.indexOf(job.id);
  // the job being transcribed has already left the queue, so it counts as one ahead
  const ahead = Math.max(0, position) + (running && running.id !== job.id ? 1 : 0);
  const paused = status === "transcribing" && !workerOnline;

  return (
    <article className={s.page} id="transcript" aria-labelledby="doc-title">
      <div className={s.foreEdge} aria-hidden>
        {status === "queued" ? (
          <svg className={s.ribbonOpen} width="14" height="40" viewBox="0 0 14 40" aria-hidden>
            <path d="M0.75 0v39l6.25-6 6.25 6V0" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        ) : (
          <span className={s.ribbon} data-state={status} style={{ "--p": `${paused ? 0 : Math.max(progress, 6)}%` } as React.CSSProperties} />
        )}
      </div>

      <header className={s.docHead}>
        <div>
          <h2 id="doc-title" className={s.docTitle}>
            {title}
          </h2>
          <p className={s.docMeta}>
            {[clock(job.durationSec) && `${clock(job.durationSec)} long`, job.captions && `${job.captions} captions`, when(job.createdAt)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {status === "done" && (
          <div className={s.docActions}>
            <button className={`${s.btn} ${s.btnGilt}`} onClick={download} disabled={!srt}>
              <DownloadIcon />
              Download .srt
            </button>
            <button className={s.btnQuiet} onClick={copy} disabled={!caps.length}>
              <CopyIcon />
              {copied ? "Copied" : "Copy text"}
            </button>
          </div>
        )}
      </header>

      {status === "done" &&
        (srtError ? (
          <p className={s.rubricNote}>The captions couldn&apos;t be loaded. Reload the page to try again.</p>
        ) : !srt ? (
          <p className={s.waitNote}>Opening the captions…</p>
        ) : (
          <div aria-label="Captions" role="list">
            {/* set in short leaves so each pair of columns reads down, then across, like a page */}
            {leaves(caps, 24).map((leaf) => (
              <div key={leaf[0].n} className={s.scripture} role="presentation">
                {leaf.map((c) => (
                  <div key={c.n} className={s.verse} role="listitem">
                    <time className={s.ref}>{clock(c.start)}</time>
                    <p>
                      <sup className={s.vn}>{c.n}</sup>
                      {c.text}
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}

      {status === "transcribing" &&
        (paused ? (
          <div className={s.pending}>
            <p className={s.rubricNote}>
              <strong>Paused.</strong> {workerLabel} went off partway through. It will start this one over as soon as it&apos;s back on.
            </p>
          </div>
        ) : (
          <div className={s.pending}>
            <p className={s.bigFigure}>
              {job.progress}
              <span className={s.ordinal}>%</span>
            </p>
            <p className={s.pendingText}>Transcribing on {workerLabel}.</p>
          </div>
        ))}

      {status === "queued" && (
        <div className={s.pending}>
          <p className={s.bigFigure}>
            {ahead + 1}
            <span className={s.ordinal}>{ordinal(ahead + 1).slice(-2)}</span>
            <span className={s.figureUnit}>in line</span>
          </p>
          <p className={s.pendingText}>
            {!workerOnline
              ? `${workerLabel} is off right now. This starts on its own once it's back on.`
              : ahead === 0
                ? "Starting in a few seconds."
                : running && running.id !== job.id && ahead === 1
                  ? `Starts when “${baseName(running.name)}” finishes.`
                  : `${ahead} files are ahead of this one.`}
          </p>
        </div>
      )}

      {status === "failed" && (
        <div className={s.pending}>
          <p className={s.rubricNote}>
            <strong>This one didn&apos;t work.</strong> {job.error}
          </p>
          <div className={s.docActions}>
            {job.mediaUrl ? (
              <button className={s.btn} onClick={() => act("POST", `/api/jobs/${job.id}/retry`)} disabled={working}>
                <RetryIcon />
                Try again
              </button>
            ) : (
              <p className={s.pendingText}>Upload the file again to retry.</p>
            )}
          </div>
        </div>
      )}

      <footer className={s.docFoot}>
        {confirming ? (
          <span className={s.confirm}>
            Remove “{title}” and its captions?
            <button className={s.linkBtn} data-tone="rubric" onClick={() => act("DELETE", `/api/jobs/${job.id}`)} disabled={working}>
              Remove
            </button>
            <button className={s.linkBtn} onClick={() => setConfirming(false)}>
              Keep it
            </button>
          </span>
        ) : (
          <button className={s.linkBtn} onClick={() => setConfirming(true)}>
            Remove from list
          </button>
        )}
      </footer>
    </article>
  );
}

function leaves<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function ordinal(n: number) {
  const suf = n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th";
  return `${n}${suf}`;
}

function EmptyPage() {
  return (
    <article className={s.page}>
      <div className={s.foreEdge} aria-hidden />
      <h2 className={s.docTitle}>How it works</h2>
      <ol className={s.scripture} data-intro>
        <li className={s.verse}>
          <span className={s.ref} />
          <p>
            <sup className={s.vn}>1</sup>Export the finished voiceover from your recorder or editor as MP3, WAV or M4A.
          </p>
        </li>
        <li className={s.verse}>
          <span className={s.ref} />
          <p>
            <sup className={s.vn}>2</sup>Drop it in the box above. It uploads, then waits for the transcriber.
          </p>
        </li>
        <li className={s.verse}>
          <span className={s.ref} />
          <p>
            <sup className={s.vn}>3</sup>When it says Ready, read it through here and download the .srt.
          </p>
        </li>
        <li className={s.verse}>
          <span className={s.ref} />
          <p>
            <sup className={s.vn}>4</sup>In Filmora, drag the .srt onto the timeline above the voiceover, starting at 0:00.
          </p>
        </li>
      </ol>
    </article>
  );
}

function ImportGuide() {
  return (
    <article className={`${s.page} ${s.guide}`}>
      <div className={s.foreEdge} aria-hidden />
      <h1 className={s.docTitle}>Importing into Filmora</h1>
      <ol className={s.scripture}>
        {[
          "Put the voiceover on the timeline first, starting at 0:00. The captions are timed to the audio file exactly as it was uploaded.",
          "Drag the downloaded .srt into the Media panel, or use File, then Import Media.",
          "Drag the .srt from the Media panel onto a track above the video. Line its left edge up with the start of the voiceover.",
          "To style every caption at once, select one on the timeline, change the font, size and background in the Subtitle panel, then click Apply to All.",
          "If you trim the start of the voiceover, move the caption track by the same amount so the words stay in sync.",
        ].map((t, i) => (
          <li key={i} className={s.verse}>
            <span className={s.ref} />
            <p>
              <sup className={s.vn}>{i + 1}</sup>
              {t}
            </p>
          </li>
        ))}
      </ol>
      <p className={s.guideNote}>
        Names and scripture words are sometimes misheard. Skim the transcript before you build the video; it&apos;s quicker to fix the words in Filmora&apos;s subtitle editor than to re-time them.
      </p>
    </article>
  );
}
