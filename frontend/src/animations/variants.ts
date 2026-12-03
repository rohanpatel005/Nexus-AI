import type { Variants, Transition } from 'framer-motion';

export const springGeometric: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 36,
  mass: 0.85,
};

export const easeArchitectural: Transition = {
  duration: 0.24,
  ease: [0.16, 1, 0.3, 1],
};

/* Clipping-mask headline reveal */
export const clipReveal: Variants = {
  hidden: {
    clipPath: 'inset(0 0 100% 0)',
    opacity: 0,
    y: 12,
  },
  visible: {
    clipPath: 'inset(0 0 0% 0)',
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] },
  },
};

/* Rectangular panel reveal */
export const panelReveal: Variants = {
  hidden: {
    opacity: 0,
    x: 16,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    x: 16,
    transition: { duration: 0.16 },
  },
};

/* Circle expansion transition */
export const circleExpand: Variants = {
  hidden: { scale: 0, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: { type: 'spring', stiffness: 360, damping: 28 },
  },
  exit: { scale: 0, opacity: 0, transition: { duration: 0.14 } },
};

/* Grid-based card entrance */
export const gridTile: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const messageEntrance: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
  },
};

export const directionalPage: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.14 },
  },
};

export const dropdownVariants: Variants = {
  hidden: { opacity: 0, y: -4 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.12 },
  },
};
