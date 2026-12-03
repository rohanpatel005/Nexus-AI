import { motion } from 'framer-motion';

export function GeometricLoader({ label = 'PROCESSING' }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-3 py-1" aria-label={label}>
      <div className="flex items-center gap-1.5">
        <motion.span
          className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]"
          animate={{ scale: [0.8, 1.15, 0.8] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="h-2.5 w-2.5 bg-[var(--accent-yellow)]"
          animate={{ rotate: [0, 90, 90] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="h-2.5 w-2.5 rounded-full bg-[var(--accent-green)]"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: 0.3, ease: 'easeInOut' }}
        />
      </div>
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
        {label}
      </span>
    </div>
  );
}
