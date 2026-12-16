import { useCallback, useEffect, useRef } from 'react'
import { useAppStore, type LoadPhase } from '../store/useAppStore'
import { beginIntro, intro, skipIntro } from '../three/introClock'

interface Step {
  phase: LoadPhase
  at: number
}

const STEPS: Step[] = [
  { phase: 'formation', at: 1400 },
  { phase: 'activation', at: 2600 },
  { phase: 'access', at: 3600 },
]

export function useEmergenceSequence() {
  const setLoadPhase = useAppStore((s) => s.setLoadPhase)
  const timers = useRef<number[]>([])

  const clear = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }, [])

  const start = useCallback(() => {
    clear()
    setLoadPhase('chaos')
    if (intro.mode !== 'plain') {
      beginIntro()
      return
    }
    STEPS.forEach(({ phase, at }) => {
      timers.current.push(window.setTimeout(() => setLoadPhase(phase), at))
    })
  }, [clear, setLoadPhase])

  const skip = useCallback(() => {
    clear()
    if (intro.mode !== 'plain') {
      skipIntro()
      return
    }
    setLoadPhase('access')
  }, [clear, setLoadPhase])

  useEffect(() => clear, [clear])

  return { start, skip }
}
