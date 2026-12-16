import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import '../../styles/projects-floor.css'
import { projects } from '../../content/projects'
import { openProject, projectNav } from '../../three/TransitionManager'
import { floorLayout, subscribeFloorLayout } from '../../three/regions/keyframes'
import { LEDGER_PITCH, floorState } from '../../three/regions/positions'
import { useAppStore } from '../../store/useAppStore'
import { ProjectsFloorWord } from '../pages/projects/ProjectsFloorWord'

export const useFloorLayout = (): boolean => useSyncExternalStore(subscribeFloorLayout, floorLayout)

export function FloorRows() {
  const marker = useRef<HTMLSpanElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<Element | null>(null)
  const hovered = useAppStore((s) => s.hoveredProjectId)
  const setHovered = useAppStore((s) => s.setHoveredProjectId)
  const view = useAppStore((s) => s.view)
  const [sel, setSel] = useState(projects[0].id)
  useEffect(() => {
    if (hovered) setSel(hovered)
  }, [hovered])
  useLayoutEffect(() => setHost(marker.current?.closest('.overlay') ?? null), [])

  useEffect(() => {
    const id = projectNav.openerId
    if (!host || !id) return
    projectNav.openerId = null
    if (document.activeElement && document.activeElement !== document.body) return
    projectNav.restoring = true
    document.querySelector<HTMLElement>(`.pf-rows [data-project-id="${id}"]`)?.focus({ preventScroll: true })
    projectNav.restoring = false
  }, [host])

  useEffect(() => {
    const upd = () => {
      const nav = document.querySelector('.nav-orbit')?.getBoundingClientRect()
      floorState.right = nav && nav.left > innerWidth * 0.5 ? nav.left - 24 : innerWidth - 48
      wrap.current?.style.setProperty('--pf-pitch', `${Math.round(innerHeight * LEDGER_PITCH)}px`)
    }
    upd()
    addEventListener('resize', upd)
    return () => removeEventListener('resize', upd)
  }, [host])
  const clear = (id: string) => {
    if (useAppStore.getState().hoveredProjectId === id) setHovered(null)
  }

  return (
    <>
      <span ref={marker} className="pf-marker" hidden />
      <p className="sr-only">Select a project from the list, or select an orb.</p>
      {host && view !== 'detail' && createPortal(<ProjectsFloorWord />, host)}
      {host &&
        createPortal(
          <div ref={wrap} className={`project-list pf-wrap${view === 'detail' ? ' is-off' : ''}`}>
            <ul role="list" aria-label="Projects" className="pf-rows">
              {projects.map((p, i) => (
                <li
                  key={p.id}
                  ref={(el) => {
                    floorState.rows[i] = el
                  }}
                  className={sel === p.id ? 'pf-item is-sel' : 'pf-item'}
                >
                  <button
                    type="button"
                    className="pf-row"
                    data-lock-target="row"
                    data-project-id={p.id}
                    onClick={() => openProject(p.id)}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setHovered(p.id)
                    }}
                    onPointerLeave={() => clear(p.id)}
                    onFocus={() => {
                      if (!projectNav.restoring) setHovered(p.id)
                    }}
                    onBlur={() => clear(p.id)}
                  >
                    <span className="pf-row__idx">{String(p.position).padStart(2, '0')}</span>
                    <span className="pf-row__title">{p.title}</span>
                    <span className="pf-row__year">{p.year}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>,
          host,
        )}
    </>
  )
}
