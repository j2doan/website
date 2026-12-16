import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { transitionToSection } from '../three/TransitionManager'
import { runLocked } from '../three/transitionLock'
import { SECTIONS } from '../config/sections'

export function useKeyboardShortcuts() {
  const loadPhase = useAppStore((s) => s.loadPhase)

  useEffect(() => {
    if (loadPhase !== 'access') return

    const shortcutMap = new Map<string, number>()
    SECTIONS.forEach((_, i) => shortcutMap.set(String(i + 1), i))

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (useAppStore.getState().qrOpen) return
      const target = e.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
      }
      const index = shortcutMap.get(e.key)
      if (index !== undefined) {
        runLocked(() => transitionToSection(index))
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [loadPhase])
}
