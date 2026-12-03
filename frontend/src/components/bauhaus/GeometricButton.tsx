import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from 'framer-motion';

interface GeometricButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function GeometricButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: GeometricButtonProps) {
  const sizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs'
      : size === 'lg'
      ? 'px-5 py-3 text-sm'
      : 'px-4 py-2 text-xs';

  const variantClass =
    variant === 'primary'
      ? 'bg-[var(--accent-primary)] text-[#F8F5ED] border border-[var(--accent-primary)] hover:opacity-90'
      : variant === 'secondary'
      ? 'bg-[var(--text-primary)] text-[var(--bg-primary)] border border-[var(--text-primary)] hover:opacity-90'
      : variant === 'outline'
      ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:border-[var(--text-primary)]'
      : 'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]';

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      className={`inline-flex items-center justify-center gap-2 font-display font-semibold tracking-wide transition-colors disabled:opacity-40 ${sizeClass} ${variantClass} ${className}`}
      {...(props as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}
