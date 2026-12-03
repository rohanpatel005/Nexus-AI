import { motion } from 'framer-motion';
import { NexusLogo } from './NexusLogo';

export function SplashScreen() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-primary)] nexus-grid-bg"
    >
      <div
        className="pointer-events-none absolute h-64 w-64 rounded-full blur-3xl opacity-20"
        style={{
          background: 'radial-gradient(circle, var(--accent-primary) 0%, transparent 70%)',
        }}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center gap-4"
      >
        <NexusLogo size={52} animated />
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold tracking-[0.22em] text-[var(--text-primary)]">
            NEXUS AI
          </span>
        </div>
        <div className="h-0.5 w-28 overflow-hidden rounded-full bg-[var(--border-subtle)]">
          <motion.div
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#8B7CFF] to-[#42D6C5]"
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
