import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { DUR, EASE_OUT } from '../../config/motionTokens'
import { useAppStore } from '../../store/useAppStore'

export function SheetLink({ href, label }: { href: string; label: string }) {
  return (
    <a className="kit-btn" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`} data-lock-target="button">
      {label}
    </a>
  )
}

export function DetailSheet({
  open,
  onClose,
  title,
  meta,
  actions,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  meta?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}) {
  const quiet = !!useReducedMotion() || useAppStore((s) => s.motionPaused)
  const root = useRef<HTMLElement>(null)
  const opener = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    opener.current = document.activeElement as HTMLElement | null
    const raf = requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('.kit-sheet__title')?.focus({ preventScroll: true }))
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      } else if (e.key === 'Tab' && root.current) {
        const f = [...root.current.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"], .kit-sheet__title')].filter((n) => !n.hasAttribute('disabled'))
        if (!f.length) return
        const a = document.activeElement
        if (e.shiftKey && (a === f[0] || !root.current.contains(a))) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && a === f[f.length - 1]) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey, true)
      opener.current?.focus?.({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const t = quiet ? { duration: 0 } : { duration: DUR.mid, ease: EASE_OUT }
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          ref={root}
          key="sheet"
          role="dialog"
          aria-labelledby="kit-sheet-title"
          className="kit-sheet"
          initial={{ clipPath: quiet ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)', transition: t }}
          exit={{ clipPath: 'inset(0 0 0 0)', opacity: quiet ? 1 : 0, transition: quiet ? { duration: 0 } : { duration: DUR.fast } }}
        >
          <button type="button" className="kit-btn kit-sheet__back" data-lock-target="button" onClick={onClose} aria-keyshortcuts="Escape">
            Back <span className="kit-sheet__kbd" aria-hidden="true">Esc</span>
          </button>
          <h3 id="kit-sheet-title" className="kit-sheet__title" tabIndex={-1}>
            {title}
          </h3>
          {meta && <p className="kit-sheet__meta">{meta}</p>}
          <div className="kit-sheet__body">{children}</div>
          {actions && <div className="kit-sheet__actions">{actions}</div>}
        </motion.section>
      )}
    </AnimatePresence>
  )
}
