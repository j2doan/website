import { projects } from '../../content/projects'
import { openProject, projectNav } from '../../three/TransitionManager'
import { useAppStore } from '../../store/useAppStore'
import { CATEGORY_LABEL } from '../meta'
import { FloorRows, useFloorLayout } from './FloorRows'

export function Projects() {
  const floor = useFloorLayout()
  const hovered = useAppStore((s) => s.hoveredProjectId)
  const setHovered = useAppStore((s) => s.setHoveredProjectId)
  const clearHovered = (id: string) => {
    if (useAppStore.getState().hoveredProjectId === id) setHovered(null)
  }
  if (floor) return <FloorRows />
  return (
    <>
      <p className="sx-hint">Click on a project below or select an orbiting orb.</p>
      <div className="project-list" role="group" aria-label="Projects">
        {projects.map((p) => (
          <button
            key={p.id}
            type="button"
            className={hovered === p.id ? 'project-list__item is-linked' : 'project-list__item'}
            data-lock-target="row"
            data-project-id={p.id}
            onClick={() => openProject(p.id)}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') setHovered(p.id)
            }}
            onPointerLeave={() => clearHovered(p.id)}
            onFocus={() => {
              if (!projectNav.restoring) setHovered(p.id)
            }}
            onBlur={() => clearHovered(p.id)}
          >
            <span className="project-list__index">{String(p.position).padStart(2, '0')}</span>
            <span className="project-list__body">
              <span className="project-list__line">
                <span className="project-list__title">{p.title}</span>
                {p.featured && <span className="project-list__tag">FEATURED</span>}
              </span>
              <span className="project-list__meta">
                <span className="project-list__cat">
                  <span className="nw">{CATEGORY_LABEL[p.category]} {'·'}</span> <span className="nw">{p.year}</span>
                </span>
              </span>
            </span>
            <span className="project-list__arrow" aria-hidden="true">
              →
            </span>
          </button>
        ))}
      </div>
    </>
  )
}
