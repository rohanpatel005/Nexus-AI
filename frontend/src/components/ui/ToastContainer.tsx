import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useUIStore } from '@/stores/useUIStore';

export function ToastContainer() {
  const { toasts, removeToast } = useUIStore();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon =
            t.type === 'success'
              ? CheckCircle2
              : t.type === 'error' || t.type === 'warning'
              ? AlertCircle
              : Info;
          const barColor =
            t.type === 'success'
              ? 'var(--accent-green)'
              : t.type === 'error'
              ? 'var(--accent-primary)'
              : t.type === 'warning'
              ? 'var(--accent-yellow)'
              : 'var(--text-primary)';

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex items-start gap-2.5 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3.5 py-2.5 shadow-lg"
              style={{ borderLeftWidth: '4px', borderLeftColor: barColor }}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: barColor }} />
              <p className="flex-1 text-xs leading-relaxed text-[var(--text-primary)]">{t.message}</p>
              <button
                onClick={() => removeToast(t.id)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
