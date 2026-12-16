import { useEffect } from 'react'
import { SECTION_ORDER, useAppStore } from '../store/useAppStore'
import { scrollState } from '../scroll/scroll'
import { stepProject, transitionToSection } from '../three/TransitionManager'
import { runLocked } from '../three/transitionLock'
import { isPlain } from '../ui/usePlainLayout'

const MIN_DX = 60
const MAX_MS = 600
const INTERACTIVE = 'button, a, input, textarea, select, summary, [role="button"], nav, .guide, .project-orb'

function inHorizontalScroller(target: Element): boolean {
  for (let n: Element | null = target; n && n !== document.documentElement; n = n.parentElement) {
    const ox = getComputedStyle(n).overflowX
    if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 1) return true
  }
  return false
}

export function useSwipeStepper() {
  useEffect(() => {
    let start: { x: number; y: number; t: number; project: boolean } | null = null

    const onStart = (e: TouchEvent) => {
      start = null
      if (e.touches.length !== 1 || !(e.target instanceof Element)) return
      const { view, introPlaying, qrOpen } = useAppStore.getState()
      if (introPlaying || qrOpen || isPlain()) return
      const project = view === 'detail' && !!e.target.closest('.project-panel')
      if (view !== 'overview' && !project) return
      if (e.target.closest(INTERACTIVE)) return
      if (inHorizontalScroller(e.target)) return
      const t = e.touches[0]
      start = { x: t.clientX, y: t.clientY, t: e.timeStamp, project }
    }

    const onMove = (e: TouchEvent) => {
      if (!start) return
      const t = e.touches[0]
      const dx = t.clientX - start.x
      const dy = t.clientY - start.y
      if (e.timeStamp - start.t > MAX_MS) {
        start = null
        return
      }
      if (Math.abs(dy) > MIN_DX && Math.abs(dy) > Math.abs(dx)) {
        start = null
        return
      }
      if (Math.abs(dx) <= MIN_DX || Math.abs(dx) <= 1.5 * Math.abs(dy)) return
      const dir = dx < 0 ? 1 : -1
      const wasProject = start.project
      start = null
      if (wasProject) {
        stepProject(dir)
        return
      }
      runLocked(() => {
        const next = Math.round(scrollState.target * (SECTION_ORDER.length - 1)) + dir
        if (next >= 0 && next < SECTION_ORDER.length) transitionToSection(next)
      })
    }

    const clear = () => {
      start = null
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', clear)
    window.addEventListener('touchcancel', clear)
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', clear)
      window.removeEventListener('touchcancel', clear)
    }
  }, [])
}
