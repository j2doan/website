import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { projects } from '../content/projects'
import { useAppStore } from '../store/useAppStore'
import { CATEGORY_LABEL } from './meta'
import { ProjectArtworkCard, useArtworkPlacement } from './ProjectArtworkCard'
import { ArtworkStage } from './ArtworkStage'
import { rich } from './RichText'
import { ExtMark } from './ExtMark'
import { stepProject, projectNav } from '../three/TransitionManager'
import { ProjectLayers } from './project/ProjectLayers'
import { EASE_OUT as EASE, DUR } from '../config/motionTokens'

const SORTED = [...projects].sort((a, b) => a.position - b.position)
const pad = (n: number) => String(n).padStart(2, '0')


export function ProjectPanel() {
  const view = useAppStore((s) => s.view)
  const activeProjectId = useAppStore((s) => s.activeProjectId)
  const setView = useAppStore((s) => s.setView)
  const reduced = useAppStore((s) => s.quality.reducedMotion || s.motionPaused)

  const project = projects.find((p) => p.id === activeProjectId) ?? null
  const open = view === 'detail'
  const placement = useArtworkPlacement()
  const headingFocus = useRef(false)
  const wasOpen = useRef(false)

  const close = () => {
    setView('overview')
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowLeft') stepProject(-1)
      else if (e.key === 'ArrowRight') stepProject(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (open) {
      wasOpen.current = true
      document.querySelector<HTMLElement>('.project-panel__title')?.focus({ preventScroll: true })
      return
    }
    if (!wasOpen.current) return
    wasOpen.current = false
    const row = projectNav.openerId
      ? document.querySelector<HTMLElement>(`.project-list [data-project-id="${projectNav.openerId}"]`)
      : null
    if (row) {
      projectNav.restoring = true
      row.focus({ preventScroll: true })
      projectNav.restoring = false
    }
    else (document.activeElement as HTMLElement | null)?.blur()
  }, [open])

  useEffect(() => {
    if (open && document.activeElement?.classList.contains('project-panel__title')) headingFocus.current = true
  }, [open, activeProjectId])

  const index = project ? SORTED.findIndex((p) => p.id === project.id) : -1
  const prev = index >= 0 ? SORTED[(index - 1 + SORTED.length) % SORTED.length] : null
  const next = index >= 0 ? SORTED[(index + 1) % SORTED.length] : null

  const dirRef = useRef(1)
  const lastIndex = useRef(index)
  if (index >= 0 && index !== lastIndex.current) {
    const n = SORTED.length
    dirRef.current = (index - lastIndex.current + n) % n <= n / 2 ? 1 : -1
    lastIndex.current = index
  }

  const contentDelay = reduced ? 0 : 0.08
  const dy = reduced ? 0 : 12
  const body: Variants = {
    hidden: {},
    show: { transition: { delayChildren: contentDelay, staggerChildren: reduced ? 0 : 0.07 } },
    exit: { opacity: 0, transition: { duration: DUR.instant } },
  }
  const item: Variants = {
    hidden: { opacity: 0, y: dy },
    show: { opacity: 1, y: 0, transition: { duration: DUR.mid, ease: EASE } },
  }
  const cardItem: Variants = {
    hidden: { opacity: 0, scale: reduced ? 1 : 0.94 },
    show: { opacity: 1, scale: 1, transition: { duration: DUR.slow, ease: EASE } },
  }

  return (
    <>
      <div className="sr-only" role="status">
        {open && project && index >= 0 ? `Project ${index + 1} of ${SORTED.length}: ${project.title}` : ''}
      </div>
      <AnimatePresence>
        {open && project && (
          <motion.section
            key="project-panel"
            className={`project-panel project-panel--detail`}
            initial={{ opacity: 0, y: reduced ? 0 : 16 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUR.mid, ease: EASE } }}
            exit={{ opacity: 0, y: reduced ? 0 : 8, transition: { duration: DUR.quick, ease: EASE } }}
            aria-label="Project details"
          >
            <ProjectLayers id={project.id} dir={dirRef.current} reduced={reduced} />
            <div className="project-panel__bar">
              <button
                type="button"
                className="pgs__go pgs__go--exit project-panel__exit"
                aria-label="Back to main menu"
                aria-keyshortcuts="Escape"
                data-lock-target="button"
                onClick={close}
              >
                <span className="pgs__go-plate">
                  <span className="pgs__go-label">MAIN MENU</span>
                </span>
              </button>
              <div className="project-panel__nav" role="group" aria-label="Project navigation">
                <button
                  type="button"
                  className="project-panel__step"
                  aria-label={`Previous project: ${prev?.title ?? ''}`}
                  aria-keyshortcuts="ArrowLeft"
                  onClick={() => stepProject(-1)}
                >
                  <span className="pp-un" aria-hidden="true">&lt;</span>
                </button>
                <span className="project-panel__pos">
                  <span className="pp-un">{pad(project.position)} / {pad(SORTED.length)}</span>
                </span>
                <button
                  type="button"
                  className="project-panel__step"
                  aria-label={`Next project: ${next?.title ?? ''}`}
                  aria-keyshortcuts="ArrowRight"
                  onClick={() => stepProject(1)}
                >
                  <span className="pp-un" aria-hidden="true">&gt;</span>
                </button>
              </div>
            </div>
            <div className="project-panel__scroller">
              <AnimatePresence mode="wait">
                <motion.div
                  key={project.id}
                  className="project-panel__body"
                  variants={body}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                >
                  <span className="project-panel__ghost" aria-hidden="true">
                    {pad(project.position)}
                  </span>
                  {placement === 'panel' && (
                    <motion.div variants={cardItem}>
                      <ProjectArtworkCard project={project} compact />
                    </motion.div>
                  )}
                  <motion.div variants={item} className="project-panel__cat">
                    {project.year} / {CATEGORY_LABEL[project.category]}
                  </motion.div>
                  <motion.h2
                    variants={item}
                    className="project-panel__title"
                    data-long={project.title.length > 30 ? '' : undefined}
                    tabIndex={-1}
                    ref={(el: HTMLHeadingElement | null) => {
                      if (el && headingFocus.current) {
                        headingFocus.current = false
                        el.focus({ preventScroll: true })
                      }
                    }}
                  >
                    {project.title}
                  </motion.h2>
                  <motion.div variants={item} className="project-panel__rule" aria-hidden="true" />
                  <motion.div variants={item} className="project-panel__meta">
                    {project.tags.map((t) => (
                      <span key={t} className="project-panel__tag">
                        {t}
                      </span>
                    ))}
                  </motion.div>
                  <motion.p variants={item} className="project-panel__desc">
                    {rich(project.description)}
                  </motion.p>
                  {project.links && project.links.length > 0 && (
                    <motion.div variants={item} className="project-panel__links">
                      <span className="project-panel__links-title">LINKS</span>
                      {project.links.map((link, li) =>
                        link.url ? (
                          <a
                            key={`${link.label}-${li}`}
                            className="project-panel__link"
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${link.label} (opens in a new tab)`}
                          >
                            <span className="pp-un">{link.label} <ExtMark /></span>
                          </a>
                        ) : (
                          <span key={`${link.label}-${li}`} className="project-panel__link project-panel__link--empty">
                            <span className="pp-un">{link.label}</span>
                          </span>
                        ),
                      )}
                    </motion.div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.section>
        )}
        {open && project && placement === 'center' && <ArtworkStage key={`art-${project.id}`} project={project} />}
      </AnimatePresence>
    </>
  )
}
