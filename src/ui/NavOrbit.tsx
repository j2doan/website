import { useSyncExternalStore, type CSSProperties } from 'react'
import { Experiments, type NavPosition } from '../config/experiments'
import { SECTION_ORDER, useAppStore } from '../store/useAppStore'
import { transitionToSection } from '../three/TransitionManager'
import { runLocked } from '../three/transitionLock'
import { SECTION_META } from './meta'
import { usePlainLayout } from './usePlainLayout'

let navPos: NavPosition = Experiments.navPosition
const navSubs = new Set<() => void>()
document.documentElement.dataset.nav = navPos
const useNavPos = () =>
  useSyncExternalStore((f) => (navSubs.add(f), () => void navSubs.delete(f)), () => navPos)

export function NavOrbit() {
  const pos = useNavPos()
  const loadPhase = useAppStore((s) => s.loadPhase)
  const section = useAppStore((s) => s.section)
  const view = useAppStore((s) => s.view)
  const introPlaying = useAppStore((s) => s.introPlaying)

  const plain = usePlainLayout()
  const lingering = view === 'overview'
  const visible = plain || lingering
  const leaving = view !== 'overview' && !plain
  if (loadPhase !== 'access' && !(introPlaying && loadPhase !== 'void')) return null

  return (
    <>
    {visible && (
    <nav
      className={`nav-orbit nav-orbit--${pos}${leaving ? ' is-leaving' : ''}${introPlaying ? ' is-intro' : ''}`}
      aria-label="Sections"
    >
      <div className="nav-orbit__list">
        {SECTION_ORDER.map((s, i) => (
          <button
            key={s}
            type="button"
            style={{ '--i': i } as CSSProperties}
            className={s === section ? 'nav-orbit__item is-active' : 'nav-orbit__item'}
            aria-label={SECTION_META[s].title}
            title={SECTION_META[s].title}
            aria-current={s === section ? 'true' : undefined}
            data-lock-target="nav"
            onClick={() => {
              runLocked(() => transitionToSection(i))
            }}
          >
            <span className="nav-orbit__label">{SECTION_META[s].title}</span>
            <span className="nav-orbit__mobile-label" aria-hidden="true">
              {SECTION_META[s].navLabel}
            </span>
          </button>
        ))}
      </div>
    </nav>
    )}
    </>
  )
}

export function NavLayer() {
  const motionPaused = useAppStore((s) => s.motionPaused)
  return (
    <div className="overlay" data-motion={motionPaused ? 'paused' : 'running'}>
      <NavOrbit />
    </div>
  )
}
