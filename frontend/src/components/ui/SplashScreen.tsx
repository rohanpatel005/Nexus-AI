import { motion } from 'framer-motion';
import { NexusLogo } from './NexusLogo';

export function SplashScreen() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-primary)] bauhaus-grid-bg"
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center gap-4 border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-10 py-8"
      >
        <NexusLogo size={48} animated />
        <div className="text-center">
          <div className="font-display text-sm font-bold tracking-[0.26em] text-[var(--text-primary)]">
            NEXUS AI
          </div>
          <div className="mt-1 font-mono text-[10px] tracking-[0.2em] text-[var(--text-secondary)]">
            INTELLIGENCE, IN MOTION.
          </div>
        </div>
        <div className="h-[3px] w-36 overflow-hidden bg-[var(--border-subtle)]">
          <motion.div
            className="h-full w-1/2 bg-[var(--accent-primary)]"
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ repeat: Infinity, duration: 1.0, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
