import { HUD } from './HUD'
import { SectionInfo } from './SectionTitle'
import { NavOrbit } from './NavOrbit'
import { ProjectPanel } from './ProjectPanel'

export function OverlayUI() {
  return (
    <div className="overlay">
      <HUD />
      <SectionInfo />
      <NavOrbit />
      <ProjectPanel />
    </div>
  )
}
