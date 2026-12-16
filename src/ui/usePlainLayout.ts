import { useEffect, useSyncExternalStore } from 'react'
import { useAppStore } from '../store/useAppStore'

export const PLAIN_MQ = '(max-width: 1179px), (max-height: 650px), (min-aspect-ratio: 5/2) and (max-height: 680px)'

const mql = window.matchMedia(PLAIN_MQ)
const sync = () => {
  document.documentElement.dataset.plain = mql.matches ? 'on' : 'off'
}
sync()
mql.addEventListener('change', sync)

export const isPlain = (): boolean => mql.matches

export function usePlainLayout(): boolean {
  return useSyncExternalStore(
    (f) => (mql.addEventListener('change', f), () => mql.removeEventListener('change', f)),
    () => mql.matches,
  )
}

export function usePlainGuard() {
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (isPlain()) e.stopImmediatePropagation()
    }
    const onKey = (e: KeyboardEvent) => {
      if (!isPlain()) return
      const vert = e.key === 'ArrowUp' || e.key === 'ArrowDown'
      const horiz = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
      if (!vert && !(horiz && useAppStore.getState().view === 'overview')) return
      e.stopImmediatePropagation()
      if (vert && !(e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable], .pl__scroll'))) {
        document.querySelector('.pl__scroll')?.scrollBy({ top: e.key === 'ArrowDown' ? 64 : -64 })
      }
    }
    window.addEventListener('wheel', onWheel, { capture: true, passive: true })
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('wheel', onWheel, true)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [])
}
