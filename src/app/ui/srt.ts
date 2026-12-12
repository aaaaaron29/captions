export interface Caption {
  n: number;
  start: number;
  end: number;
  text: string;
}

const toSec = (t: string) => {
  const m = t.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000 : 0;
};

export function parseSrt(srt: string): Caption[] {
  return srt
    .replace(/\r/g, "")
    .split(/\n{2,}/)
    .map((block) => block.trim().split("\n"))
    .filter((lines) => lines.length >= 3 && lines[1].includes("-->"))
    .map((lines) => {
      const [a, b] = lines[1].split("-->");
      return { n: +lines[0] || 0, start: toSec(a), end: toSec(b), text: lines.slice(2).join(" ") };
    });
}

export function clock(sec: number | null | undefined) {
  if (sec == null || !isFinite(sec)) return "";
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

export function plainText(caps: Caption[]) {
  return caps.map((c) => c.text).join(" ");
}

export function baseName(name: string) {
  return name.replace(/\.[a-z0-9]{2,5}$/i, "");
}

const MAX_LINE = 42;

function stamp(sec: number) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
}

/** Splits text over two lines near the middle when it's longer than one caption line. */
export function wrapCaption(text: string) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= MAX_LINE) return t;
  const mid = t.length / 2;
  let best = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? t : `${t.slice(0, best)}\n${t.slice(best + 1)}`;
}

export function toSrt(caps: Caption[]) {
  return caps
    .filter((c) => c.text.trim())
    .map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${wrapCaption(c.text)}\n`)
    .join("\n");
}

/** Index of the caption being spoken at time t, or -1 between captions. */
export function activeIndex(caps: Caption[], t: number) {
  let lo = 0;
  let hi = caps.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (caps[mid].start <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (found < 0) return -1;
  // hold the highlight through short pauses until the next caption starts
  const next = caps[found + 1];
  return t < caps[found].end + 1.5 || (next && t < next.start) ? found : -1;
}
