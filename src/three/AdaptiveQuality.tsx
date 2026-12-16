import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAppStore } from '../store/useAppStore'
import { rememberLowTier } from '../quality/quality'

const DPR_STEPS = [0.75, 1, 1.25, 1.5, 2]
const MAX_FRAME_MS = 18.5
const RAISE_FRAME_MS = 13.5
const SETTLE_MS = 1500
const WARMUP_MS = 4000
const SPIKE_MS = 250
const RAISE_HOLD_MS = 10000
const MAX_RAISE_HOLD_MS = 120000
const EMA_FACTOR = 0.08

function nearestStep(value: number): number {
  let best = DPR_STEPS[0]
  for (const step of DPR_STEPS) {
    if (Math.abs(step - value) < Math.abs(best - value)) best = step
  }
  return best
}

// Single source of truth for pixel ratio: R3F re-applies the dpr prop whenever the Canvas re-renders.
export function AdaptiveQuality({ dpr, cap, onDpr }: { dpr: number; cap: number; onDpr: (dpr: number) => void }) {
  const frameMs = useRef(16)
  const quietUntil = useRef(performance.now() + WARMUP_MS)
  const raiseAfter = useRef(0)
  const holdMs = useRef(RAISE_HOLD_MS)
  const spikes = useRef(0)
  const tierWatch = useRef<{ t0: number; ms: number[]; done: boolean }>({ t0: 0, ms: [], done: false })

  useFrame((_, dt) => {
    if (useAppStore.getState().introPlaying) {
      frameMs.current = 16
      quietUntil.current = performance.now() + SETTLE_MS
      return
    }
    if (dpr > cap) { onDpr(cap); return }
    const tw = tierWatch.current
    if (!tw.done) {
      const q = useAppStore.getState().quality
      const now0 = performance.now()
      if (tw.t0 === 0) tw.t0 = now0
      if (q.tier === 'low' || q.software || q.reducedMotion || document.visibilityState === 'hidden') tw.done = true
      else if (now0 - tw.t0 > 400) {
        tw.ms.push(dt * 1000)
        if (now0 - tw.t0 > 2400 && tw.ms.length >= 8) {
          tw.done = true
          const s = [...tw.ms].sort((x, y) => x - y)
          if (s[s.length >> 1] > 24) {
            useAppStore.getState().setTier('low')
            rememberLowTier()
          }
        }
      }
    }
    const ms = dt * 1000
    if (ms > SPIKE_MS) {
      if (++spikes.current < 3) return
    } else spikes.current = 0
    frameMs.current += (ms - frameMs.current) * EMA_FACTOR

    const now = performance.now()
    if (now < quietUntil.current) return

    let next = dpr
    if (frameMs.current > MAX_FRAME_MS) {
      next = Math.max(DPR_STEPS[0], nearestStep(dpr * 0.75))
    } else if (frameMs.current < RAISE_FRAME_MS && dpr < cap && now > raiseAfter.current) {
      next = Math.min(cap, nearestStep(dpr * 1.25))
    }
    if (next === dpr) return

    if (next < dpr) {
      raiseAfter.current = now + holdMs.current
      holdMs.current = Math.min(holdMs.current * 2, MAX_RAISE_HOLD_MS)
    }
    frameMs.current = (MAX_FRAME_MS + RAISE_FRAME_MS) / 2
    quietUntil.current = now + SETTLE_MS
    onDpr(next)
  })

  return null
}
