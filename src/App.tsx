import { lazy, Suspense, useEffect, useState } from 'react'
import { motion, MotionConfig } from 'framer-motion'
import { OverlayUI } from './ui/OverlayUI'
import { NavLayer } from './ui/NavOrbit'
import { ProfileStage } from './ui/pages/profile/ProfileStage'
import { Fallback } from './ui/Fallback'
import { useScrollStepper } from './hooks/useScrollStepper'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useEmergenceSequence } from './hooks/useEmergenceSequence'
import { useAppStore } from './store/useAppStore'
import { preloadImages } from './loader/preloadAssets'
import { usePlainLayout } from './ui/usePlainLayout'


const Scene = lazy(() => import('./three/Scene').then((m) => ({ default: m.Scene })))

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

export default function App() {
  const [webgl] = useState(supportsWebGL)
  const [sceneReady, setSceneReady] = useState(false)
  const loadPhase = useAppStore((s) => s.loadPhase)
  const introPlaying = useAppStore((s) => s.introPlaying)
  const onProfile = useAppStore((s) => s.section === 'profile' && s.view === 'overview')
  const plainLayout = usePlainLayout()
  const motionPaused = useAppStore((s) => s.motionPaused)
  const emergence = useEmergenceSequence()
  const gateOpen = sceneReady

  useScrollStepper()
  useKeyboardShortcuts()


  useEffect(() => {
    if (!sceneReady || introPlaying || loadPhase !== 'access') return
    const id = window.setTimeout(() => void preloadImages(), 300)
    return () => window.clearTimeout(id)
  }, [sceneReady, introPlaying, loadPhase])

  useEffect(() => {
    if (!gateOpen || loadPhase !== 'void') return
    emergence.start()
  }, [emergence.start, gateOpen, loadPhase])

  useEffect(() => {
    if (loadPhase === 'access' && !introPlaying) return
    const skip = () => emergence.skip()
    window.addEventListener('pointerdown', skip, { once: true })
    window.addEventListener('keydown', skip, { once: true })
    return () => {
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
    }
  }, [emergence.skip, loadPhase, introPlaying])

  return (
    <MotionConfig reducedMotion={motionPaused ? 'always' : 'user'}>
    <div className="app">
      {webgl ? (
        <>
            <div className="scene-root" aria-hidden="true">
              <Suspense fallback={null}>
                <Scene onReady={() => setSceneReady(true)} />
              </Suspense>
            </div>
            {loadPhase === 'access' && <OverlayUI />}
            {loadPhase !== 'void' && <NavLayer />}
            {loadPhase !== 'void' && <ProfileStage />}
            <motion.div
              className="asset-wait"
              aria-label="Preparing experience"
              aria-busy={!gateOpen}
              initial={{ opacity: 1 }}
              animate={{ opacity: gateOpen ? 0 : 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
            </motion.div>
            {gateOpen && loadPhase !== 'void' && (loadPhase !== 'access' || introPlaying) && (
              <div className={loadPhase === 'access' ? 'intro-hint intro-hint--late' : 'intro-hint'}>
                <span>Click or press any key to skip</span>
              </div>
            )}
            {loadPhase === 'access' && !introPlaying && onProfile && (
              <div className="intro-hint intro-hint--scroll">
                {plainLayout ? (
                  <span>Use the nav bar to explore</span>
                ) : (
                  <>
                    <span className="hint-fine">Scroll or use arrow keys to explore</span>
                    <span className="hint-touch">Swipe to explore</span>
                  </>
                )}
              </div>
            )}
        </>
      ) : (
        <Fallback />
      )}
    </div>
    </MotionConfig>
  )
}
