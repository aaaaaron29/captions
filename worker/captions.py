"""Turn faster-whisper word timings into readable SRT captions."""

MAX_LINE = 42          # characters per line
MAX_CHARS = MAX_LINE * 2
MAX_SECONDS = 6.0
MAX_GAP = 0.8          # a pause this long starts a new caption
MIN_SECONDS = 0.7


def timestamp(t: float) -> str:
    ms_total = max(0, int(round(t * 1000)))
    h, rem = divmod(ms_total, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def wrap(text: str) -> str:
    if len(text) <= MAX_LINE:
        return text
    spaces = [i for i, c in enumerate(text) if c == " "]
    if not spaces:
        return text
    mid = len(text) // 2
    i = min(spaces, key=lambda i: abs(i - mid))
    return text[:i] + "\n" + text[i + 1:]


def chunk(words):
    """words: iterable of objects with .start, .end, .word"""
    caps, cur = [], []

    def joined(ws):
        return "".join(w.word for w in ws).strip()

    def flush():
        if cur:
            caps.append([cur[0].start, cur[-1].end, joined(cur)])
            cur.clear()

    for w in words:
        if cur and (
            len(joined(cur + [w])) > MAX_CHARS
            or w.end - cur[0].start > MAX_SECONDS
            or w.start - cur[-1].end > MAX_GAP
        ):
            flush()
        cur.append(w)
        if w.word.strip().endswith((".", "?", "!")) and len(joined(cur)) > 20:
            flush()
    flush()

    # give very short captions (a lone "Amen.") time to be read, without overlapping the next one
    for i, c in enumerate(caps):
        if c[1] - c[0] < MIN_SECONDS:
            limit = caps[i + 1][0] if i + 1 < len(caps) else c[0] + MIN_SECONDS
            c[1] = min(c[0] + MIN_SECONDS, limit)
    return caps


def to_srt(caps) -> str:
    out = []
    for n, (a, b, text) in enumerate(caps, 1):
        out.append(f"{n}\n{timestamp(a)} --> {timestamp(b)}\n{wrap(text)}\n")
    return "\n".join(out)
