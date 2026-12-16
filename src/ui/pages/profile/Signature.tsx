import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { BEATS, SIG_LEN, intro } from '../../../three/introClock'
import { SIG_STROKES, SIG_VIEW } from './signatureData'

const UNIT = Math.max(...SIG_STROKES.map((s) => s.delay + s.dur))

export type SigMode = 'hidden' | 'draw' | 'static'

export function Signature({ mode, run, span = SIG_LEN }: { mode: SigMode; run: number; span?: number }) {
  const k = span / UNIT
  const id = useId().replace(/:/g, '')
  const ref = useRef<SVGSVGElement>(null)
  const [lens, setLens] = useState<number[] | null>(null)
  useLayoutEffect(() => {
    setLens(Array.from(ref.current?.querySelectorAll<SVGPathElement>('[data-center]') ?? []).map((p) => p.getTotalLength()))
  }, [])
  useEffect(() => {
    if (mode !== 'draw' || !lens) return
    const svg = ref.current
    if (!svg) return
    const w0 = performance.now()
    let raf = 0
    const step = () => {
      const t = intro.active ? intro.t - BEATS.sigStart : (performance.now() - w0) / 1000
      const done = t >= span + 0.05
      for (const a of svg.getAnimations({ subtree: true })) a.currentTime = (done ? span + 1 : Math.max(0, t)) * 1000
      if (!done) raf = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(raf)
  }, [mode, lens, run, span])
  return (
    <svg key={run} ref={ref} className="pf-sig" data-mode={mode} viewBox={SIG_VIEW} aria-hidden="true" focusable="false">
      <g display="none">{SIG_STROKES.map((s, i) => <path key={i} data-center d={s.d} />)}</g>
      {lens && SIG_STROKES.map((s, i) => (
        <g key={i}>
          <mask id={`pf-sig-${id}-${i}`} maskUnits="userSpaceOnUse" x="-100" y="-100" width="1500" height="1500">
            <path
              d={s.d}
              fill="none"
              stroke="#fff"
              strokeWidth={s.w}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ ['--len' as string]: lens[i], ['--dur' as string]: `${(s.dur * k).toFixed(3)}s`, ['--delay' as string]: `${(s.delay * k).toFixed(3)}s`, ['--ease' as string]: s.ease }}
            />
          </mask>
          <path d={s.o} fill="#fff" fillRule="nonzero" mask={`url(#pf-sig-${id}-${i})`} />
        </g>
      ))}
    </svg>
  )
}
