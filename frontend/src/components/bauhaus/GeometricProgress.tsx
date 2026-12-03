interface GeometricProgressProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  color?: string;
}

export function GeometricProgress({
  value,
  size = 56,
  strokeWidth = 5,
  label,
  color = 'var(--accent-primary)',
}: GeometricProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="butt"
          />
        </svg>
        <span className="absolute font-mono text-[11px] font-semibold text-[var(--text-primary)]">
          {Math.round(clamped)}%
        </span>
      </div>
      {label && (
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
          {label}
        </span>
      )}
    </div>
  );
}
