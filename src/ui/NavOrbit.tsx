import { SECTION_ORDER, useAppStore } from '../store/useAppStore'
import { transitionToSection } from '../three/TransitionManager'
import { acquireTransitionLock } from '../three/transitionLock'
import { SECTION_META } from './meta'
import { SectionIcon } from './icons'

export function NavOrbit() {
  const loadPhase = useAppStore((s) => s.loadPhase)
  const section = useAppStore((s) => s.section)
  const view = useAppStore((s) => s.view)

  if (loadPhase !== 'access' || view !== 'overview') return null

  return (
    <nav className="nav-orbit" aria-label="Sections">
      <div className="nav-orbit__list">
        {SECTION_ORDER.map((s, i) => (
          <button
            key={s}
            type="button"
            className={s === section ? 'nav-orbit__item is-active' : 'nav-orbit__item'}
            aria-label={SECTION_META[s].title}
            title={SECTION_META[s].title}
            aria-current={s === section ? 'true' : undefined}
            onClick={() => {
              if (!acquireTransitionLock()) return
              transitionToSection(i)
            }}
          >
            <SectionIcon section={s} className="nav-orbit__icon" />
            <span className="nav-orbit__label">{SECTION_META[s].title}</span>
            <span
              className={`nav-orbit__mobile-label${SECTION_META[s].title.length > 10 ? ' is-long' : ''}`}
              aria-hidden="true"
            >
              {SECTION_META[s].title}
            </span>
          </button>
        ))}
      </div>
    </nav>
  )
}
