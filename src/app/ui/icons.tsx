type P = { size?: number; className?: string };
const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const UploadIcon = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15" /></svg>
);
export const DownloadIcon = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" /></svg>
);
export const CopyIcon = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}><rect x="8.5" y="8.5" width="11" height="11" rx="1.5" /><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></svg>
);
export const RetryIcon = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4" /></svg>
);
export const LockIcon = ({ size = 18, className }: P) => (
  <svg {...base(size)} className={className}><rect x="5" y="10.5" width="14" height="9.5" rx="1.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
);

/** A bookmark ribbon with a forked tail. `state` picks the material mark. */
export function Ribbon({ state, className }: { state: "queued" | "transcribing" | "done" | "failed"; className?: string }) {
  const fill = state === "done" ? "var(--gilt)" : state === "queued" ? "none" : "var(--rubric)";
  const stroke = state === "queued" ? "var(--ink)" : "none";
  return (
    <svg width="10" height="16" viewBox="0 0 10 16" className={className} aria-hidden>
      <path d="M1 0.5h8v15L5 11.6 1 15.5z" fill={fill} stroke={stroke} strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

export const PlayIcon = ({ size = 18, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
    <path d="M8 5.5v13a.75.75 0 0 0 1.14.64l10.4-6.5a.75.75 0 0 0 0-1.28L9.14 4.86A.75.75 0 0 0 8 5.5z" fill="currentColor" />
  </svg>
);
export const PauseIcon = ({ size = 18, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
    <rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" />
    <rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" />
  </svg>
);
