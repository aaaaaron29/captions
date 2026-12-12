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
