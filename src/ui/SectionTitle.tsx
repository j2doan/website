import { motion, useAnimationControls } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { transitionToSection } from '../three/TransitionManager'
import { useAppStore, type SectionId } from '../store/useAppStore'
import { SECTION_META } from './meta'
import { SECTION_ORDER } from '../config/sections'
import { runLocked } from '../three/transitionLock'
import { SectionBody } from './sections/SectionBodies'
import { BEATS, intro } from '../three/introClock'
import { EASE_OUT } from '../config/motionTokens'
import { usePlainLayout } from './usePlainLayout'

const CLOSED = (dir: number) => (dir >= 0 ? 'inset(0% 100% 0% 0% round 4px)' : 'inset(0% 0% 0% 100% round 4px)')
const OPEN = 'inset(0% 0% 0% 0% round 4px)'

function SectionStepper({ section }: { section: SectionId }) {
  const index = SECTION_ORDER.indexOf(section)
  const move = (nextIndex: number) => {
    runLocked(() => transitionToSection(nextIndex))
  }

  return (
    <div
      className={`section-stepper${index === 0 ? ' is-first' : index === SECTION_ORDER.length - 1 ? ' is-last' : ''}`}
      role="group"
      aria-label="Previous or next section"
    >
      {index > 0 && (
        <button
          type="button"
          className="section-stepper__button"
          onClick={() => move(index - 1)}
        >
          <span aria-hidden="true">←</span> PREVIOUS
        </button>
      )}
      {index < SECTION_ORDER.length - 1 && (
        <button
          type="button"
          className="section-stepper__button"
          onClick={() => move(index + 1)}
        >
          NEXT <span aria-hidden="true">→</span>
        </button>
      )}
    </div>
  )
}

export function SectionInfo() {
  const section = useAppStore((s) => s.section)
  const view = useAppStore((s) => s.view)
  const motionPaused = useAppStore((s) => s.motionPaused)
  const backdropControls = useAnimationControls()
  const infoControls = useAnimationControls()
  const panelRef = useRef<HTMLDivElement>(null)
  const visible = view !== 'detail'
  const [shown, setShown] = useState(section)
  const shownRef = useRef(shown)
  shownRef.current = shown
  const armed = useRef(false)
  const idx = useRef(SECTION_ORDER.indexOf(section))
  const dir = useRef(1)
  const token = useRef(0)
  const still = () => motionPaused || matchMedia('(prefers-reduced-motion: reduce)').matches

  const reveal = (d: number) => {
    panelRef.current?.scrollTo(0, 0)
    if (still()) {
      backdropControls.set({ opacity: 1, x: 0, rotate: -4 })
      infoControls.set({ opacity: 1, x: 0, rotate: 0, clipPath: OPEN })
      return
    }
    backdropControls.set({ opacity: 0, x: -d * 12, rotate: -4 })
    infoControls.set({ opacity: 0, x: -d * 12, rotate: 0, clipPath: CLOSED(d) })
    const t = { duration: 0.28, ease: EASE_OUT }
    void backdropControls.start({ opacity: 1, x: 0 }, t)
    void infoControls.start({ opacity: 1, x: 0, clipPath: OPEN }, t)
  }

  const swapTo = (next: SectionId, d: number) => {
    if (shownRef.current === next) reveal(d)
    else setShown(next)
  }

  useLayoutEffect(() => {
    const next = SECTION_ORDER.indexOf(section)
    if (!armed.current) {
      idx.current = next
      return
    }
    const d = next >= idx.current ? 1 : -1
    idx.current = next
    dir.current = d
    const my = ++token.current
    if (still()) {
      swapTo(section, d)
      return
    }
    const t = { duration: 0.12, ease: [0.4, 0, 1, 1] as const }
    void backdropControls.start({ opacity: 0, x: d * 8 }, t)
    void infoControls.start({ opacity: 0, x: d * 10 }, t).then(() => {
      if (my === token.current) swapTo(section, d)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section])

  useLayoutEffect(() => {
    if (!armed.current) return
    reveal(dir.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown])

  useEffect(() => {
    if (view === 'detail') {
      armed.current = false
      return
    }
    if (armed.current) return
    armed.current = true
    if (shownRef.current !== section) {
      setShown(section)
      return
    }
    const wait = intro.active && !intro.skipped ? Math.max(0, BEATS.panelAt - intro.t) : 0
    const quick = intro.active && intro.skipped
    if (wait > 0 || quick) {
      panelRef.current?.scrollTo(0, 0)
      backdropControls.set({ opacity: 0, rotate: -90 })
      infoControls.set({ opacity: 0, rotate: -90, clipPath: 'inset(0 100% 0 0 round 4px)' })
      void backdropControls.start(
        { opacity: 1, rotate: -4 },
        { duration: quick ? 0.3 : 0.75, delay: wait, ease: [0.16, 1, 0.3, 1] },
      )
      void infoControls.start(
        { opacity: 1, rotate: 0, clipPath: 'inset(0 0% 0 0 round 4px)' },
        { duration: quick ? 0.3 : 0.6, delay: wait, ease: [0.16, 1, 0.3, 1] },
      )
    } else {
      reveal(1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, visible])

  useEffect(() => {
    const el = panelRef.current
    if (!el) return
    const stage = el.parentElement
    const upd = () => {
      el.dataset.fade = el.scrollHeight - el.scrollTop - el.clientHeight > 4 ? 'on' : 'off'
      const c = el.querySelector<HTMLElement>('.section-info__content')
      const full = stage ? stage.clientHeight * 0.85 : 0
      if (!stage || !c || !full || shown === 'profile' || window.innerWidth <= 720) {
        stage?.removeAttribute('data-fit')
        return
      }
      const cs = getComputedStyle(el)
      const chrome = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 2
      stage.style.setProperty('--fit-h', `${Math.round(Math.min(full, Math.max(full * 0.6, c.offsetHeight + chrome)))}px`)
      stage.dataset.fit = ''
    }
    upd()
    el.addEventListener('scroll', upd, { passive: true })
    window.addEventListener('resize', upd)
    const ro = new ResizeObserver(upd)
    ro.observe(el)
    const c = el.querySelector('.section-info__content')
    if (c) ro.observe(c)
    return () => {
      el.removeEventListener('scroll', upd)
      window.removeEventListener('resize', upd)
      ro.disconnect()
    }
  }, [shown, visible])

  const plain = usePlainLayout()
  if (!visible) return null
  const meta = SECTION_META[shown]

  return (
    <motion.div
      className={`section-info-stage${shown === 'profile' ? ' is-hero' : ''}`}
      data-shell="console"
    >
      <motion.div
        className="section-info__backdrop"
        aria-hidden="true"
        initial={false}
        style={{ opacity: 0 }}
        animate={backdropControls}
      />
      <motion.div
        ref={panelRef}
        className="section-info"
        initial={false}
        style={{ opacity: 0 }}
        animate={infoControls}
      >
        <div className="section-info__content" key={shown}>
          <h2 className="sr-only">{meta.title}</h2>
          <SectionBody section={shown} />
          {!plain && <SectionStepper section={shown} />}
        </div>
      </motion.div>
    </motion.div>
  )
}
