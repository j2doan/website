import { useEffect, useState } from 'react'
import { skills as groups } from '../../../content/skills'
import { VerticalWord } from '../../VerticalWord'
import { useAppStore } from '../../../store/useAppStore'
import { N, SKILL_CARDS, focusIndex, ring, settleShown, stepRing, useFocusIndex } from '../../../three/skillsRingState'

export function SkillsPage() {
  const idx = useFocusIndex()
  const [all, setAll] = useState(false)
  useEffect(() => {
    ring.all = all
  }, [all])
  useEffect(() => () => void (ring.all = false), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && ring.all) {
        e.stopPropagation()
        setAll(false)
        return
      }
      if ((e.key === 'v' || e.key === 'V') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat) {
        if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return
        if (useAppStore.getState().view !== 'overview') return
        e.stopPropagation()
        setAll((a) => !a)
        return
      }
      if (ring.all) return
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (!d || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return
      if (useAppStore.getState().view !== 'overview') return
      const n = focusIndex() + d
      if (n < 0 || n >= N) return
      e.stopPropagation()
      stepRing(d)
    }
    const cv = document.querySelector<HTMLElement>('.scene-root canvas')
    if (cv) (cv.style.touchAction = 'none'), (cv.style.cursor = 'grab')
    const ok = (e: Event) => !ring.all && !!cv && e.target === cv && useAppStore.getState().view === 'overview'
    let pid = -1
    let lx = 0
    let lt = 0
    const colPx = () => Math.max(120, window.innerWidth * 0.17)
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || !ok(e) || pid !== -1) return
      pid = e.pointerId
      lx = e.clientX
      lt = e.timeStamp
      ring.dragging = true
      ring.vel = 0
      ;(e.target as Element).setPointerCapture?.(pid)
      document.body.style.cursor = 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pid) return
      const dc = -(e.clientX - lx) / colPx()
      const dt = Math.max(0.008, (e.timeStamp - lt) / 1000)
      ring.off += dc
      ring.offT = ring.off
      ring.vel = ring.vel * 0.6 + (dc / dt) * 0.4
      lx = e.clientX
      lt = e.timeStamp
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pid) return
      pid = -1
      ring.dragging = false
      if (e.timeStamp - lt > 90) ring.vel = 0
      ring.vel = Math.max(-4, Math.min(4, ring.vel))
      if (ring.vel === 0 || useAppStore.getState().motionPaused || useAppStore.getState().quality.reducedMotion) {
        ring.vel = 0
        settleShown()
      }
      document.body.style.cursor = ''
    }
    const block = (e: TouchEvent) => void (ok(e) && e.stopPropagation())
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('touchstart', block, { capture: true, passive: true })
    window.addEventListener('touchmove', block, { capture: true, passive: true })
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('touchstart', block, true)
      window.removeEventListener('touchmove', block, true)
      if (cv) (cv.style.touchAction = ''), (cv.style.cursor = '')
      ring.dragging = false
      document.body.style.cursor = ''
    }
  }, [])

  const cur = SKILL_CARDS[idx]
  return (
    <div className="pgc pgs">
      <h2 className="sr-only">Skills</h2>
      <VerticalWord>ABILITIES</VerticalWord>
      <div className="pgs__ctl">
        <button type="button" className={`pgs__go${all ? ' pgs__go--exit' : ''}`} aria-pressed={all} data-lock-target="button" onClick={() => setAll((a) => !a)}>
          <span className="pgs__go-plate">
            <span className="pgs__go-label">{all ? 'MAIN MENU' : 'VIEW ALL'}</span>
          </span>
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {all ? 'Showing all skills' : `${cur.name}, ${cur.group}, ${idx + 1} of ${N}`}
      </p>
      <div className="sr-only">
        {groups.map((g) => (
          <section key={g.id}>
            <h3>{g.title}</h3>
            <ul>
              {g.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
