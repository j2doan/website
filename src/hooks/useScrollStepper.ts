import { useEffect } from 'react'
import { SECTION_ORDER, useAppStore } from '../store/useAppStore'
import { scrollState } from '../scroll/scroll'
import { runLocked } from '../three/transitionLock'

const LAST = SECTION_ORDER.length - 1
const STEP_PX = 40
const GESTURE_GAP_MS = 200

function isWithinScrollable(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  let node: Element | null = target
  while (node && node !== document.documentElement) {
    const overflowY = window.getComputedStyle(node).overflowY
    if (
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      node.scrollHeight > node.clientHeight + 1
    ) {
      return true
    }
    node = node.parentElement
  }
  return false
}

export function useScrollStepper() {
  const loadPhase = useAppStore((s) => s.loadPhase)
  const view = useAppStore((s) => s.view)

  useEffect(() => {
    if (loadPhase !== 'access') return

    let acc = 0
    let lastWheel = 0
    let lastStep = 0
    let lastAbs = 0
    const stepWhole = (dir: number) =>
      runLocked(() => {
        const idx = Math.round(scrollState.target * LAST) + dir
        if (idx >= 0 && idx <= LAST) scrollState.target = idx / LAST
      })

    const onWheel = (e: WheelEvent) => {
      if (useAppStore.getState().qrOpen) return
      if (view !== 'overview') return
      if (isWithinScrollable(e.target)) return
      if (e.ctrlKey) return
      e.preventDefault()
      const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY
      const now = performance.now()
      const tail = now - lastStep < 900 && now - lastWheel < 150 && Math.abs(px) < 50 && Math.abs(px) <= lastAbs
      lastAbs = Math.abs(px)
      if (tail) {
        lastWheel = now
        return
      }
      if (now - lastWheel > GESTURE_GAP_MS || Math.sign(px) !== Math.sign(acc)) acc = 0
      lastWheel = now
      acc += px
      if (Math.abs(acc) < STEP_PX) return
      const dir = acc > 0 ? 1 : -1
      acc = 0
      lastStep = now
      stepWhole(dir)
    }

    const onKey = (e: KeyboardEvent) => {
      if (useAppStore.getState().qrOpen) return
      if (view !== 'overview') return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && isWithinScrollable(e.target)) return
      const down = e.key === 'ArrowDown' || e.key === 'ArrowRight'
      const up = e.key === 'ArrowUp' || e.key === 'ArrowLeft'
      if (!down && !up) return
      stepWhole(down ? 1 : -1)
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
  }, [loadPhase, view])
}
