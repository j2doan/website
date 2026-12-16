import { useState } from 'react'
import { SPRING } from '../config/motionTokens'
import { motion } from 'framer-motion'
import type { Project } from '../content/types'
import { ProjectArtworkCard } from './ProjectArtworkCard'

export function ArtworkStage({ project }: { project: Project }) {
  const [live, setLive] = useState(false)
  return (
    <motion.div
      className="artwork-stage"
      initial={{ opacity: 0, y: 24, rotateY: -135 }}
      animate={{ opacity: 1, y: 0, rotateY: 0 }}
      exit={{ opacity: 0, y: 24, rotateY: 135, transition: {
        type: 'spring', stiffness: 60, damping: 15, restDelta: 3, restSpeed: 60,
        opacity: { type: 'spring', stiffness: 60, damping: 15, restDelta: 0.05, restSpeed: 0.5 },
      } }}
      transition={SPRING.card}
      style={{ transformPerspective: 1100 }}
      onAnimationComplete={() => setLive(true)}
    >
      <ProjectArtworkCard project={project} live={live} />
    </motion.div>
  )
}
