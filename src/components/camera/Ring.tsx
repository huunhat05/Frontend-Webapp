/** Vòng xoay tải (CircularProgressIndicator): cung quay, có thể kèm vòng nền. */
export function Ring({ size, color, stroke, track }: { size: number; color: string; stroke: number; track?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="animate-spin" role="status" aria-label="Đang tải">
      {track && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * 0.7} ${c}`}
      />
    </svg>
  );
}
