import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { gridTile } from '@/animations/variants';

interface WorkspaceTileProps {
  number: string;
  title: string;
  description: string;
  accent: string;
  icon: ReactNode;
  onClick: () => void;
  featured?: boolean;
}

export function WorkspaceTile({
  number,
  title,
  description,
  accent,
  icon,
  onClick,
  featured = false,
}: WorkspaceTileProps) {
  return (
    <motion.button
      variants={gridTile}
      whileHover={{ y: -2 }}
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-secondary)] p-5 text-left transition-colors hover:border-[var(--text-primary)] ${
        featured ? 'md:col-span-2' : ''
      }`}
    >
      <div className="flex w-full items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-primary)]"
            style={{ color: accent }}
          >
            {icon}
          </div>
          <span className="font-mono text-[11px] font-semibold tracking-widest text-[var(--text-secondary)]">
            {number}
          </span>
        </div>
        <ArrowUpRight className="h-4 w-4 text-[var(--text-secondary)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)]" />
      </div>

      <div className="mt-5">
        <h3 className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
          {title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      </div>

      <div
        className="mt-4 h-[2px] w-8 transition-all duration-200 group-hover:w-full"
        style={{ backgroundColor: accent }}
      />
    </motion.button>
  );
}
