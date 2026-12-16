import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { heroCopy } from '../../../content/heroCopy'
import { useAppStore } from '../../../store/useAppStore'
import { BEATS, BURN_LEN, intro } from '../../../three/introClock'
import { BurnFx, clearBurnLayers, prepareBurnLayers } from './BurnFx'
import { Signature, type SigMode } from './Signature'

function useProfileShown(): boolean {
  const section = useAppStore((s) => s.section)
  const view = useAppStore((s) => s.view)
  const introPlaying = useAppStore((s) => s.introPlaying)
  return section === 'profile' && view === 'overview' && !introPlaying
}

export function ProfileStage() {
  const shown = useProfileShown()
  const [burn, setBurn] = useState(false)
  const [burnSeen, setBurnSeen] = useState(false)
  const [sig, setSig] = useState<{ mode: SigMode; run: number }>({ mode: 'static', run: 0 })
  const introPlaying = useAppStore((s) => s.introPlaying)
  const paused = useAppStore((s) => s.motionPaused)
  useLayoutEffect(() => {
    if (!introPlaying) return
    let raf = 0
    {
      const st0 = useAppStore.getState()
      if (intro.active && !intro.skipped && !st0.motionPaused && !st0.quality.reducedMotion) setSig((s) => ({ mode: 'hidden', run: s.run }))
    }
    let burnStarted = false
    let sigStarted = false
    const timers: number[] = []
    if (intro.active && !intro.skipped) timers.push(window.setTimeout(() => void prepareBurnLayers(), 250))
    const stop = () => {
      timers.forEach((t) => window.clearTimeout(t))
      clearBurnLayers()
      setBurn(false)
      setSig((s) => ({ mode: 'static', run: s.run }))
    }
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (burnStarted || sigStarted) {
        if (intro.skipped) {
          cancelAnimationFrame(raf)
          stop()
          return
        }
      }
      if (burnStarted && sigStarted) return
      const st = useAppStore.getState()
      if (!intro.active || intro.skipped || st.motionPaused || st.quality.reducedMotion) return
      if (!burnStarted && intro.t >= BEATS.burnStart) {
        burnStarted = true
        setBurn(true)
        setBurnSeen(true)
        timers.push(window.setTimeout(() => setBurn(false), 4000))
      }
      if (!sigStarted && intro.t >= BEATS.sigStart) {
        sigStarted = true
        setSig((s) => ({ mode: 'draw', run: s.run }))
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      if (!sigStarted) setSig((s) => ({ mode: 'static', run: s.run }))
    }
  }, [introPlaying])
  const host = document.querySelector('.app')
  if (!host) return null
  const copy = heroCopy
  const chars = Math.max(...copy.headline.map((l) => l.length))
  return createPortal(
    <>
    <div className="pf-hero" data-show={shown ? '' : undefined} data-burn={burn && !paused ? '' : undefined} data-held={burnSeen && introPlaying ? '' : undefined}
      data-burn-fx={burn && !paused ? '' : undefined} aria-hidden="true" style={{ ['--pf-chars' as string]: chars }}>
      <div className="pf-hero__headwrap">
        <p className="pf-hero__headline">
          {copy.headline.map((l) => (
            <span key={l} data-t={l}>
              {l}
            </span>
          ))}
        </p>
        {burn && !paused && <BurnFx len={BURN_LEN} onDone={() => setBurn(false)} />}
        <div className="pf-sig-anchor">
          <Signature mode={paused ? 'static' : sig.mode} run={sig.run} />
        </div>
      </div>
    </div>
    </>,
    host,
  )
}
