import { useEffect, useRef } from 'react'
import { useAppStore } from '../store/useAppStore'

const STIFFNESS = 30

export function usePointerParallax() {
  const pointer = useRef({ x: 0, y: 0 })
  const state = useRef({ x: 0, y: 0, vx: 0, vy: 0 })
  const out = useRef({ x: 0, y: 0 })
  const fine = useRef(false)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)')
    const onMq = () => (fine.current = mq.matches)
    onMq()
    mq.addEventListener('change', onMq)
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = 1 - (e.clientY / window.innerHeight) * 2
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      mq.removeEventListener('change', onMq)
    }
  }, [])

  return (dt: number, active: boolean, reset: boolean) => {
    const s = state.current
    if (!fine.current) return out.current
    if (reset) {
      s.x = s.y = s.vx = s.vy = 0
    } else if (active && !useAppStore.getState().hoveredProjectId) {
      const d = Math.min(dt, 1 / 30)
      const c = 2 * Math.sqrt(STIFFNESS)
      s.vx += (STIFFNESS * (pointer.current.x - s.x) - c * s.vx) * d
      s.vy += (STIFFNESS * (pointer.current.y - s.y) - c * s.vy) * d
      s.x += s.vx * d
      s.y += s.vy * d
    }
    out.current.x = s.x
    out.current.y = s.y
    return out.current
  }
}
