import { useEffect, useState } from 'react'
import { profile } from '../../../content/profile'
import { badgeRig } from '../../../three/linktreeBadge'
import { SECTION_META } from '../../meta'
import { useAppStore } from '../../../store/useAppStore'
import { VerticalWord } from '../../VerticalWord'
import '../../../styles/qr.css'

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

const NAMES: Record<string, string> = { linkedin: 'LinkedIn', github: 'GitHub' }
const nameOf = (label: string) => NAMES[label.toLowerCase()] ?? label
const MAX_LINKS = 2

function QrPlaceholder() {
  const finder = (x: number, y: number) => (
    <g key={`${x}${y}`}>
      <rect x={x} y={y} width="7" height="7" fill="#050505" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#ececec" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#050505" />
    </g>
  )
  return (
    <svg className="pgl__qrsvg" viewBox="0 0 25 25" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="pgl-hatch" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="1" height="2" fill="#050505" opacity="0.55" />
        </pattern>
      </defs>
      <rect width="25" height="25" fill="#ececec" />
      <rect x="9" y="9" width="7" height="16" fill="url(#pgl-hatch)" />
      <rect x="9" y="0" width="16" height="7" fill="url(#pgl-hatch)" />
      <rect x="18" y="18" width="5" height="5" fill="none" stroke="#050505" strokeWidth="1" />
      {finder(0, 0)}
      {finder(18, 0)}
      {finder(0, 18)}
    </svg>
  )
}

export function LinkBadge() {
  const links = profile.contact.slice(0, MAX_LINKS)
  const qrRow = useAppStore((s) => s.linktreeQr)
  const setQr = useAppStore((s) => s.setLinktreeQr)
  const section = useAppStore((s) => s.section)
  const sel = links.find((c) => c.label.toLowerCase() === qrRow)
  const [note, setNote] = useState('')
  useEffect(() => {
    if (section === 'linktree') setQr('linkedin')
  }, [section, setQr])
  const select = (c: { label: string }) => {
    const key = c.label.toLowerCase() as 'linkedin' | 'github'
    if (qrRow === key) return
    setQr(key)
    setNote(`QR code for ${nameOf(c.label)} shown on badge`)
  }
  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!d || !(e.target as HTMLElement).matches?.('.pgl__plate')) return
    e.preventDefault()
    const i = links.findIndex((c) => c.label.toLowerCase() === qrRow)
    const next = links[(i + d + links.length) % links.length]
    select(next)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.pgl__plate[data-key="${next.label.toLowerCase()}"]`)?.focus())
  }
  return (
    <div className="pgc pgl">
      <h2 className="sr-only">{SECTION_META.linktree.title}</h2>
      <div className="pgl__black pgl__black--l" aria-hidden="true" />
      <div className="pgl__band" aria-hidden="true" />
      <div className="pgl__gray2" aria-hidden="true"><i /><i /></div>
      <div className="pgl__black pgl__black--r" aria-hidden="true" />
      <VerticalWord>CONNECT</VerticalWord>
      <ul className="pgl__entries" role="radiogroup" aria-label="Link to show on badge" onKeyDown={onKey}>
        {links.map((c) => {
          const on = qrRow === c.label.toLowerCase()
          return (
            <li key={c.label} className="pgl__entry" data-on={on || undefined}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                className="pgl__plate"
                data-key={c.label.toLowerCase()}
                aria-label={`${nameOf(c.label)}, shows its QR code on the badge`}
                onClick={() => select(c)}
              >
                <span className="pgl__nm">{c.label}</span>
                <span className="pgl__hs">{host(c.url)}</span>
              </button>
              <a
                className="pgl__open"
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={on ? 0 : -1}
                aria-hidden={on ? undefined : true}
                aria-label={`Open ${host(c.url)} in a new tab`}
              >
                OPEN
              </a>
            </li>
          )
        })}
      </ul>
      <div className="sr-only" role="status" aria-live="polite">
        {note}
      </div>
      <div
        className="pgl__badge"
        data-n={links.length}
        ref={(el) => {
          badgeRig.el = el
        }}
      >
        <div
          className="pgl__card"
          ref={(el) => {
            badgeRig.card = el
          }}
        >
          <div className="pgl__paper">
            <div className="pgl__head" aria-hidden="true">
              CONNECT
            </div>
            {sel && (
              <button
                type="button"
                className="pgl__qrfull"
                data-lock-target="row"
                aria-haspopup="dialog"
                aria-label={`${nameOf(sel.label)} QR code, ${host(sel.url)}. Show large`}
                onClick={() => {
                  if (!useAppStore.getState().introPlaying) useAppStore.getState().setQrOpen(sel.label.toLowerCase() as 'linkedin' | 'github')
                }}
              >
                {sel.qr ? <img className="pgl__qrsvg" src={`${import.meta.env.BASE_URL}${sel.qr}`} alt="" /> : <QrPlaceholder />}
                <span className="pgl__qrcap">{sel.label}</span>
                <span className="pgl__qrhost">{host(sel.url)}</span>
              </button>
            )}
          </div>
        </div>
        <canvas
          className="pgl__arm"
          aria-hidden="true"
          ref={(el) => {
            badgeRig.arm = el
          }}
        />
      </div>
    </div>
  )
}
