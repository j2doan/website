import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Project } from '../content/types'
import { CATEGORY_LABEL } from './meta'
import { ARTWORK } from '../content/artwork'
import { isPlain } from './usePlainLayout'

const CARD_WIDTH = 290
const REQUIRED_GAP = 56
const STAGE_LEFT = 0.75
const STAGE_LEFT_WIDE = 0.44

export function useArtworkPlacement(): 'center' | 'panel' {
  const [mode, setMode] = useState<'center' | 'panel'>(decide)
  useEffect(() => {
    const onResize = () => setMode(decide())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return mode
}

function decide(): 'center' | 'panel' {
  const probe = document.createElement('section')
  probe.className = `project-panel project-panel--detail`
  probe.setAttribute('aria-hidden', 'true')
  probe.style.visibility = 'hidden'
  probe.style.pointerEvents = 'none'
  document.body.appendChild(probe)
  const box = probe.getBoundingClientRect()
  const panelRight = box.right
  probe.remove()
  if (!isPlain()) return window.innerWidth * STAGE_LEFT_WIDE + CARD_WIDTH / 2 + REQUIRED_GAP <= box.left ? 'center' : 'panel'
  const cardLeft = window.innerWidth * STAGE_LEFT - CARD_WIDTH / 2
  return cardLeft >= panelRight + REQUIRED_GAP ? 'center' : 'panel'
}

export function ProjectArtworkCard({
  project,
  compact = false,
  live = false,
}: {
  project: Project
  compact?: boolean
  live?: boolean
}) {
  const art = ARTWORK[project.id]
  const src = art?.src || ''
  const title = art?.title || project.title
  const caption = art?.caption || `${CATEGORY_LABEL[project.category]} · ${project.year}`
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (compact) return
    const root = rootRef.current
    if (!root) return
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      if (r.width === 0) return
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
      root.style.setProperty('--par-x', `${(dx * 2.6).toFixed(2)}deg`)
      root.style.setProperty('--par-y', `${(-dy * 2).toFixed(2)}deg`)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [compact])

  const style = { '--art-accent': project.accent } as CSSProperties

  const classes = ['art-card']
  if (compact) classes.push('art-card--compact')
  if (live) classes.push('is-live')

  return (
    <div
      ref={rootRef}
      className={classes.join(' ')}
      style={style}
    >
      {!compact && <div className="art-card__glow" aria-hidden="true" />}
      <div className="art-card__stack">
        {!compact && (
          <div className="art-card__tilt art-card__tilt--back" aria-hidden="true">
            <div className="art-card__glass art-card__glass--back" />
          </div>
        )}
        <div className="art-card__tilt">
          <div className="art-card__glass">
            <div
              className={src ? 'art-card__art' : 'art-card__art art-card__art--ph'}
              {...(src ? {} : { role: 'img', 'aria-label': title })}
            >
              {src ? (
                <img src={src} alt={title} decoding="sync" style={art?.focus ? { objectPosition: art.focus } : undefined} {...{ fetchpriority: 'high' }} />
              ) : (
                <>
                  <span className="art-card__ph-index">
                    {String(project.position).padStart(2, '0')}
                  </span>
                  <span className="art-card__ph-ring" aria-hidden="true" />
                  <span className="art-card__ph-label">DATA ARCHIVE</span>
                </>
              )}
            </div>
            <div className="art-card__info" aria-hidden="true">
              <div className="art-card__idx" />
              <div className="art-card__title">{title}</div>
              <div className="art-card__caption">{caption}</div>
            </div>
          </div>
          {!compact && src && (
            <div className="art-card__mirror" aria-hidden="true">
              <img src={src} alt="" decoding="sync" style={art?.focus ? { objectPosition: art.focus } : undefined} />
            </div>
          )}
        </div>
      </div>
      {!compact && <div className="art-card__ripple" aria-hidden="true" />}
    </div>
  )
}
