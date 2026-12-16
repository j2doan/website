import { AnimatePresence, motion } from 'framer-motion'
import { EASE_OUT as EASE, DUR, SPRING } from '../../config/motionTokens'


const LAYERS = [
  { x: -20, y: 16, r: -6 },
  { x: 16, y: -14, r: 3.6 },
  { x: 0, y: 0, r: -1.4 },
  { x: -10, y: 0, r: -7 },
]

export function ProjectLayers({ id, dir, reduced }: { id: string; dir: number; reduced: boolean }) {
  return (
    <AnimatePresence custom={dir}>
      {LAYERS.map((l, i) => (
        <motion.div
          key={`${id}-${i}`}
          aria-hidden="true"
          className={`pp-layer pp-layer--${i}`}
          custom={dir}
          initial="hidden"
          animate="show"
          exit="exit"
          variants={{
            hidden: (d: number) => ({ opacity: 0, x: l.x + (reduced ? 0 : 52 * d), y: l.y + (reduced ? 0 : 20), rotate: l.r + (reduced ? 0 : 5 * d) }),
            show: reduced
              ? { opacity: 1, x: l.x, y: l.y, rotate: l.r, transition: { duration: DUR.fast, ease: EASE } }
              : { opacity: 1, x: l.x, y: l.y, rotate: l.r, transition: { ...SPRING.snappy, delay: i * 0.03, opacity: { duration: DUR.fast, ease: EASE, delay: i * 0.03 } } },
            exit: (d: number) => ({ opacity: 0, x: l.x - (reduced ? 0 : 52 * d), y: l.y - (reduced ? 0 : 14), rotate: l.r - (reduced ? 0 : 4 * d), transition: { duration: DUR.fast, ease: EASE } }),
          }}
        />
      ))}
    </AnimatePresence>
  )
}
