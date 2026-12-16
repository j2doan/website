import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useAppStore } from '../store/useAppStore'
import { profile } from '../content/profile'
import '../styles/qr.css'

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'])
const NAMES = { linkedin: 'LinkedIn', github: 'GitHub' } as const

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (!useAppStore.getState().qrOpen) return
    e.stopImmediatePropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      useAppStore.getState().setQrOpen(null)
    } else if (e.key === 'Tab') {
      e.preventDefault()
      document.querySelector<HTMLElement>('.qr-dialog__close')?.focus()
    } else {
      const d = document.querySelector('.qr-dialog')
      if (SCROLL_KEYS.has(e.key) && d && d.scrollHeight <= d.clientHeight) e.preventDefault()
    }
  }, true)
}

export function QrDialog() {
  const qrOpen = useAppStore((s) => s.qrOpen)
  const calm = useAppStore((s) => s.motionPaused || s.quality.reducedMotion)
  const close = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!qrOpen) return
    const opener = document.activeElement as HTMLElement | null
    close.current?.focus()
    const stop = (e: Event) => {
      e.stopPropagation()
      if (dlg && dlg.scrollHeight <= dlg.clientHeight && e.cancelable) e.preventDefault()
    }
    const dlg = dialog.current
    dlg?.addEventListener('wheel', stop, { passive: false })
    dlg?.addEventListener('touchmove', stop, { passive: false })
    return () => {
      dlg?.removeEventListener('wheel', stop)
      dlg?.removeEventListener('touchmove', stop)
      let t: HTMLElement | null | undefined = opener
      if (!t?.isConnected) {
        const all = [...document.querySelectorAll<HTMLElement>('.pgl__qrfull, [aria-haspopup="dialog"]')].filter((x) => x.getClientRects().length)
        t = all.find((x) => (x.closest('.pl__row') ?? x).textContent?.toLowerCase().includes(qrOpen)) ?? all[0] ?? document.querySelector<HTMLElement>('main, [role="main"]')
        if (t && !t.matches('button, a, [tabindex]')) t.tabIndex = -1
      }
      t?.focus?.()
    }
  }, [qrOpen])

  const c = qrOpen && profile.contact.find((x) => x.label.toLowerCase() === qrOpen)
  if (!c || !c.qr) return null
  let host = ''
  try { host = new URL(c.url).hostname.replace(/^www\./, '') } catch { }
  return createPortal(
    <div className={`qr-dialog${calm ? ' is-calm' : ''}`} ref={dialog}>
      <div className="qr-dialog__box" role="dialog" aria-modal="true" aria-labelledby="qr-dialog-title">
        <div className="qr-dialog__head">
          <h2 id="qr-dialog-title" className="qr-dialog__title">{NAMES[qrOpen]}</h2>
          <p className="qr-dialog__host">{host}</p>
          <button ref={close} type="button" className="qr-dialog__close" aria-label="Close" onClick={() => useAppStore.getState().setQrOpen(null)}>
            <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f2f2f2" strokeWidth="2" strokeLinecap="square"><path d="M4 4L20 20M20 4L4 20" /></svg>
          </button>
        </div>
        <img className="qr-dialog__img" src={`${import.meta.env.BASE_URL}${c.qr}`} alt={`QR code for ${host}`} />
      </div>
    </div>,
    document.body,
  )
}
