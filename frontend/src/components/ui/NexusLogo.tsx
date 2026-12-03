import { motion } from 'framer-motion';

interface NexusLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

export function NexusLogo({ size = 28, animated = false, className = '' }: NexusLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="NEXUS AI Bauhaus Mark"
    >
      {/* Architectural Square Frame */}
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        fill="var(--bg-secondary)"
        stroke="var(--text-primary)"
        strokeWidth="1.75"
      />
      {/* Geometric Yellow Accent Bar */}
      <rect x="6" y="7" width="4" height="18" fill="var(--accent-yellow)" />
      {/* Signal Red Diagonal */}
      <motion.path
        d="M10 7L22 25"
        stroke="var(--accent-primary)"
        strokeWidth="2.8"
        strokeLinecap="square"
        initial={animated ? { opacity: 0.2 } : { opacity: 1 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      />
      {/* Architectural Green Vertical */}
      <rect x="22" y="7" width="4" height="18" fill="var(--accent-green)" />
      {/* Circle Node */}
      <motion.circle
        cx="24"
        cy="7"
        r="2.2"
        fill="var(--accent-primary)"
        initial={animated ? { scale: 0 } : { scale: 1 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, duration: 0.25 }}
      />
    </svg>
  );
}
