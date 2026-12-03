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
      aria-label="NEXUS AI Logo"
    >
      <defs>
        <linearGradient id="nexus-grad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B7CFF" />
          <stop offset="100%" stopColor="#42D6C5" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="7"
        fill="var(--bg-elevated)"
        stroke="url(#nexus-grad)"
        strokeWidth="1.5"
        strokeOpacity="0.65"
      />
      <motion.path
        d="M9.5 21.5V10.5L16 17.5L22.5 10.5V21.5"
        stroke="url(#nexus-grad)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={animated ? { opacity: 0.25 } : { opacity: 1 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.circle
        cx="16"
        cy="10"
        r="1.6"
        fill="#42D6C5"
        initial={animated ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.3 }}
      />
    </svg>
  );
}
