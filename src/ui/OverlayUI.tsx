import { SectionInfo } from './SectionTitle'
import { ProjectPanel } from './ProjectPanel'
import { useAppStore } from '../store/useAppStore'
import { SECTION_META } from './meta'
import { useVectorheartAttrs } from './vectorheart/Vectorheart'
import { useSwipeStepper } from '../hooks/useSwipeStepper'
import { profile } from '../content/profile'
import { PlainShell } from './plain/PlainShell'
import { usePlainGuard, usePlainLayout } from './usePlainLayout'
import { QrDialog } from './QrDialog'

export function OverlayUI() {
  const section = useAppStore((s) => s.section)
  const motionPaused = useAppStore((s) => s.motionPaused)
  const vh = useVectorheartAttrs()
  useSwipeStepper()
  usePlainGuard()
  const plain = usePlainLayout()
  const plainPage = plain && section !== 'profile'
  const toMain = (e: React.MouseEvent) => {
    e.preventDefault()
    document.getElementById('main')?.focus()
  }
  return (
    <div className="overlay" data-motion={motionPaused ? 'paused' : 'running'} data-plain={plainPage ? 'page' : undefined} {...vh}>
      <a className="skip-link" href="#main" onClick={toMain}>
        Skip to content
      </a>
      <h1 className="sr-only">{profile.codename}</h1>
      <p className="sr-only">
        Background: an interactive 3D scene of a wireframe figure with orbiting project orbs. All content is in the
        text below.
      </p>
      <main id="main" tabIndex={-1}>
        {plainPage ? (
          <PlainShell />
        ) : (
          <>
            <SectionInfo />
            <ProjectPanel />
          </>
        )}
      </main>
      <QrDialog />
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {SECTION_META[section].title}
      </div>
    </div>
  )
}
