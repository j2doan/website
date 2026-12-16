// Mirrors the motion tokens in src/styles/tokens.css; keep both in sync.
export const EASE_OUT = [0.16, 1, 0.3, 1] as const

export const DUR = {
  instant: 0.1,
  fast: 0.15,
  quick: 0.2,
  mid: 0.35,
  slow: 0.45,
} as const

export const SPRING = {
  snappy: { type: 'spring', stiffness: 400, damping: 30 },
  card: { type: 'spring', stiffness: 30, damping: 11, mass: 1 },
} as const
