import { motion } from 'framer-motion';

export function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 py-1" aria-label="AI is generating">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-[#8B7CFF]"
          animate={{
            opacity: [0.35, 1, 0.35],
            scale: [0.85, 1.15, 0.85],
          }}
          transition={{
            duration: 1.05,
            repeat: Infinity,
            delay: i * 0.16,
            ease: 'easeInOut',
          }}
        />
      ))}
      <span className="ml-1.5 text-xs text-[var(--text-secondary)]">Thinking...</span>
    </div>
  );
}
