"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Job } from "@/lib/types";
import { CopyIcon, DownloadIcon, PauseIcon, PlayIcon } from "./icons";
import { activeIndex, clock, parseSrt, plainText, toSrt, type Caption } from "./srt";
import s from "./caption-drop.module.css";

type SaveState = "idle" | "saving" | "saved" | "error";
const RATES = [1, 1.25, 1.5, 0.75];

export default function Reader({
  job,
  title,
  meta,
  headers,
  onChanged,
}: {
  job: Job;
  title: string;
  meta: string;
  headers: Record<string, string>;
  onChanged: () => Promise<void> | void;
}) {
  const [caps, setCaps] = useState<Caption[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [save, setSave] = useState<SaveState>("idle");
  const [touched, setTouched] = useState<Set<number>>(() => new Set());
  const [editing, setEditing] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [reverting, setReverting] = useState(false);

  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(job.durationSec ?? 0);
  const [rate, setRate] = useState(1);
  const [follow, setFollow] = useState(true);
  const [audioError, setAudioError] = useState(false);

  const jobId = job.id;

  useEffect(() => {
    let live = true;
    fetch(`/api/jobs/${jobId}/srt`, { headers })
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => live && setCaps(parseSrt(t)))
      .catch(() => live && setLoadError(true));
    return () => {
      live = false;
    };
  }, [jobId, headers]);

  /* ── saving edits ── */

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const persist = useCallback(
    (next: Caption[]) => {
      if (timer.current) clearTimeout(timer.current);
      setSave("saving");
      timer.current = setTimeout(async () => {
        try {
          const r = await fetch(`/api/jobs/${jobId}/srt`, { method: "PUT", headers, body: toSrt(next) });
          if (!r.ok) throw new Error();
          setSave("saved");
          onChanged();
        } catch {
          setSave("error");
        }
      }, 700);
    },
    [jobId, headers, onChanged],
  );

  function commit(n: number, text: string) {
    setEditing(null);
    if (!caps) return;
    const clean = text.replace(/\s+/g, " ").trim();
    const cur = caps.find((c) => c.n === n);
    if (!cur || cur.text === clean || !clean) return;
    const next = caps.map((c) => (c.n === n ? { ...c, text: clean } : c));
    setCaps(next);
    setTouched((t) => new Set(t).add(n));
    persist(next);
  }

  async function revert() {
    setReverting(true);
    try {
      const r = await fetch(`/api/jobs/${jobId}/srt?original`, { headers });
      if (!r.ok) throw new Error();
      const original = await r.text();
      const w = await fetch(`/api/jobs/${jobId}/srt?revert`, { method: "PUT", headers, body: original });
      if (!w.ok) throw new Error();
      setCaps(parseSrt(original));
      setTouched(new Set());
      setSave("idle");
      await onChanged();
    } catch {
      setSave("error");
    } finally {
      setReverting(false);
    }
  }

  /* ── playback ── */

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      if (audio.current) setTime(audio.current.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggle = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setAudioError(true));
    else a.pause();
  }, []);

  function seek(sec: number, play = true) {
    const a = audio.current;
    if (!a) return;
    a.currentTime = sec;
    setTime(sec);
    if (play && a.paused) a.play().catch(() => setAudioError(true));
  }

  // space bar plays and pauses, unless you're typing
  useEffect(() => {
    if (!job.mediaUrl) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.code !== "Space" || el.closest("textarea, input, button, select, [contenteditable]")) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [job.mediaUrl, toggle]);

  const active = useMemo(() => (caps && (playing || time > 0) ? activeIndex(caps, time) : -1), [caps, time, playing]);
  const activeN = caps && active >= 0 ? caps[active].n : null;

  // keep the spoken caption in view
  const verseRefs = useRef(new Map<number, HTMLElement>());
  useEffect(() => {
    if (!follow || !playing || activeN == null || editing != null) return;
    const el = verseRefs.current.get(activeN);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 240 || r.bottom > window.innerHeight - 48) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeN, follow, playing, editing]);

  /* ── actions ── */

  function download() {
    if (!caps) return;
    const url = URL.createObjectURL(new Blob([toSrt(caps)], { type: "application/x-subrip" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${title}.srt` });
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    if (!caps) return;
    await navigator.clipboard.writeText(plainText(caps));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const edited = !!job.editedAt || touched.size > 0;
  const pct = duration ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <>
      <header className={s.docHead}>
        <div className={s.docHeadRow}>
          <div>
            <h2 id="doc-title" className={s.docTitle}>
              {title}
            </h2>
            <p className={s.docMeta}>
              {meta}
              {edited && <span className={s.editedMark}> · Edited</span>}
            </p>
          </div>
          <div className={s.docActions}>
            <button className={`${s.btn} ${s.btnGilt}`} onClick={download} disabled={!caps || save === "saving"}>
              <DownloadIcon />
              Download .srt
            </button>
            <button className={s.btnQuiet} onClick={copy} disabled={!caps}>
              <CopyIcon />
              {copied ? "Copied" : "Copy text"}
            </button>
          </div>
        </div>

        {job.mediaUrl && !audioError ? (
          <div className={s.player}>
            <audio
              ref={audio}
              src={job.mediaUrl}
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              onLoadedMetadata={(e) => isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
              onError={() => setAudioError(true)}
            />
            <button className={s.playBtn} onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <span className={s.playTime}>
              {clock(time) || "0:00"} <span aria-hidden>/</span> {clock(duration) || "0:00"}
            </span>
            <input
              className={s.scrub}
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(time, duration || 0)}
              onChange={(e) => seek(+e.target.value, false)}
              style={{ "--pct": `${pct}%` } as React.CSSProperties}
              aria-label="Position in the audio"
            />
            <button
              className={s.rateBtn}
              onClick={() => {
                const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
                setRate(next);
                if (audio.current) audio.current.playbackRate = next;
              }}
              aria-label={`Playback speed ${rate}x`}
            >
              {rate}×
            </button>
            <label className={s.followToggle}>
              <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} />
              Follow along
            </label>
          </div>
        ) : (
          <p className={s.playerNote}>
            {audioError
              ? "The audio couldn't be played. You can still fix the words below."
              : "The audio for this one is no longer kept. You can still fix the words below."}
          </p>
        )}

        <p className={s.editHint}>
          <span>
            Click a time to hear that line. Click any line to fix its words.
          </span>
          <span className={s.saveState} data-state={save} role="status">
            {save === "saving" ? "Saving…" : save === "saved" ? "Saved" : save === "error" ? "Couldn't save. Your last change may be lost." : ""}
          </span>
          {edited && (
            <button className={s.linkBtn} onClick={revert} disabled={reverting || save === "saving"}>
              {reverting ? "Restoring…" : "Undo all edits"}
            </button>
          )}
        </p>
      </header>

      {loadError ? (
        <p className={s.rubricNote}>The captions couldn&apos;t be loaded. Reload the page to try again.</p>
      ) : !caps ? (
        <p className={s.waitNote}>Opening the captions…</p>
      ) : (
        <div aria-label="Captions" role="list">
          {/* set in short leaves so each pair of columns reads down, then across, like a page */}
          {leaves(caps, 24).map((leaf) => (
            <div key={leaf[0].n} className={s.scripture} role="presentation">
              {leaf.map((c) => (
                <div
                  key={c.n}
                  ref={(el) => {
                    if (el) verseRefs.current.set(c.n, el);
                    else verseRefs.current.delete(c.n);
                  }}
                  className={s.verse}
                  role="listitem"
                  data-active={c.n === activeN || undefined}
                  data-editing={c.n === editing || undefined}
                >
                  {job.mediaUrl && !audioError ? (
                    <button className={s.refBtn} onClick={() => seek(c.start)} aria-label={`Play from ${clock(c.start)}`}>
                      {clock(c.start)}
                    </button>
                  ) : (
                    <time className={s.ref}>{clock(c.start)}</time>
                  )}
                  {editing === c.n ? (
                    <EditBox caption={c} onDone={(t) => commit(c.n, t)} onCancel={() => setEditing(null)} />
                  ) : (
                    <p
                      className={s.verseText}
                      tabIndex={0}
                      role="button"
                      aria-label={`Caption ${c.n}: ${c.text} (press Enter to edit)`}
                      onClick={() => setEditing(c.n)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setEditing(c.n);
                        }
                      }}
                    >
                      <sup className={s.vn}>{c.n}</sup>
                      {c.text}
                      {touched.has(c.n) && <span className={s.touched} aria-label="edited" />}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function EditBox({ caption, onDone, onCancel }: { caption: Caption; onDone: (t: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(caption.text);
  const ref = useRef<HTMLTextAreaElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    if (save) onDone(value);
    else onCancel();
  };

  return (
    <div className={s.editWrap}>
      <sup className={s.vn}>{caption.n}</sup>
      <textarea
        ref={ref}
        className={s.editBox}
        value={value}
        rows={1}
        aria-label={`Edit caption ${caption.n}`}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            finish(true);
          } else if (e.key === "Escape") {
            e.preventDefault();
            finish(false);
          }
        }}
      />
      <span className={s.editKeys}>Enter to keep · Esc to cancel</span>
    </div>
  );
}

function leaves<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
