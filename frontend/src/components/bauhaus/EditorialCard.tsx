import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { gridTile } from '@/animations/variants';

interface EditorialCardProps {
  indexLabel?: string;
  title?: string;
  subtitle?: string;
  accentColor?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function EditorialCard({
  indexLabel,
  title,
  subtitle,
  accentColor = 'var(--accent-primary)',
  action,
  children,
  className = '',
}: EditorialCardProps) {
  return (
    <motion.section
      variants={gridTile}
      className={`relative border border-[var(--border-strong)] bg-[var(--bg-secondary)] ${className}`}
    >
      <div className="h-[3px] w-full" style={{ backgroundColor: accentColor }} />
      {(title || indexLabel || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div>
            {indexLabel && (
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                {indexLabel}
              </span>
            )}
            {title && (
              <h2 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </motion.section>
  );
}
