import { useEffect, useRef } from 'react'
import { BEATS, intro } from '../../../three/introClock'

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

type Geo = { s: number; hw: DOMRect; Wc: number; Hc: number; W: number; H: number; cs: CSSStyleDeclaration; font: string; spans: HTMLElement[]; bases: number[]; key: string }
type Layers = { key: string; g: Uint8Array | null; h: Uint8Array | null }
let cache: Layers | null = null

function geometry(wrap: HTMLElement, headline: HTMLElement): Geo {
  const s = Math.min(window.devicePixelRatio || 1, 1.5)
  const hw = wrap.getBoundingClientRect()
  const Wc = hw.width
  const Hc = hw.height
  const W = Math.round(Wc * s)
  const H = Math.round(Hc * s)
  const cs = getComputedStyle(headline)
  const font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * s}px ${cs.fontFamily}`
  const spans = Array.from(headline.querySelectorAll('span')) as HTMLElement[]
  const bases = spans.map((sp) => {
    const probe = document.createElement('i')
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'
    sp.appendChild(probe)
    const y = probe.getBoundingClientRect().top - hw.top
    probe.remove()
    return y
  })
  const key = `${W}x${H}|${font}|${cs.letterSpacing}|${bases.map((v) => v.toFixed(2)).join(',')}|` + spans.map((sp) => { const r = sp.getBoundingClientRect(); return [r.left - hw.left, r.top - hw.top, r.width, r.height].map((v) => v.toFixed(1)).join(',') }).join(';')
  return { s, hw, Wc, Hc, W, H, cs, font, spans, bases, key }
}
const layerCache = (geo: Geo): Layers => (cache && cache.key === geo.key ? cache : (cache = { key: geo.key, g: null, h: null }))

type Draw = (c: CanvasRenderingContext2D, drawText: (dy: number) => void) => void
const drawG = (): Draw => (_c, dt) => dt(0)
const drawH = (geo: Geo): Draw => (c, dt) => { c.filter = `blur(${12 * geo.s}px)`; dt(0) }
function makeLayer(geo: Geo, draw: Draw): Uint8ClampedArray {
  const { s, hw, W, H, cs, font, spans, bases } = geo
  const oc = document.createElement('canvas')
  oc.width = W
  oc.height = H
  const c = oc.getContext('2d', { willReadFrequently: true })!
  c.font = font
  c.fillStyle = '#fff'
  c.textBaseline = 'alphabetic'
  ;(c as unknown as { letterSpacing: string }).letterSpacing = `${parseFloat(cs.letterSpacing) * s || 0}px`
  const drawText = (dy: number) => {
    spans.forEach((sp, i) => {
      const r = sp.getBoundingClientRect()
      c.fillText((sp.textContent || '').toUpperCase(), (r.left - hw.left) * s, bases[i] * s + dy)
    })
  }
  draw(c, drawText)
  return c.getImageData(0, 0, W, H).data
}
const alpha = (geo: Geo, d: Uint8ClampedArray) => {
  const a = new Uint8Array(geo.W * geo.H)
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]
  return a
}

export async function prepareBurnLayers(): Promise<void> {
  const wrap = document.querySelector('.pf-hero__headwrap') as HTMLElement | null
  const headline = wrap?.querySelector('.pf-hero__headline') as HTMLElement | null
  if (!wrap || !headline) return
  const pause = () => new Promise<void>((r) => window.setTimeout(r, 120))
  try { await document.fonts.load(geometry(wrap, headline).font) } catch { }
  let geo = geometry(wrap, headline)
  const L = layerCache(geo)
  if (!L.g) { L.g = alpha(geo, makeLayer(geo, drawG())); await pause() }
  geo = geometry(wrap, headline)
  if (geo.key !== L.key) return
  if (!L.h) L.h = alpha(geo, makeLayer(geo, drawH(geo)))
}
export function clearBurnLayers() { cache = null }

export function BurnFx({ len, onDone }: { len: number; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const wrap = canvas?.parentElement
    const headline = wrap?.querySelector('.pf-hero__headline') as HTMLElement | null
    if (!canvas || !wrap || !headline) {
      onDone()
      return
    }
    const geo = geometry(wrap, headline)
    const { s, Wc, W, H } = geo
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    const L = layerCache(geo)
    const g = L.g ?? (L.g = alpha(geo, makeLayer(geo, drawG())))
    const h = L.h ?? (L.h = alpha(geo, makeLayer(geo, drawH(geo))))

    const N = 64
    const grid = new Float32Array(N * N).map(() => Math.random())
    const vn = (x: number, y: number) => {
      const xi = Math.floor(x), yi = Math.floor(y)
      const fx = x - xi, fy = y - yi
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
      const x0 = ((xi % N) + N) % N, y0 = ((yi % N) + N) % N, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N
      const a = grid[y0 * N + x0], b = grid[y0 * N + x1], c = grid[y1 * N + x0], d = grid[y1 * N + x1]
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
    }

    const fieldAt = (xc: number, yc: number) => xc / Wc + 0.22 * (vn(xc * 0.008, yc * 0.014) - 0.5) * 2 + 0.07 * (vn(xc * 0.05 + 7, yc * 0.05) - 0.5) * 2
    let quant: Float32Array | null = null
    const vals: number[] = []
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (g[y * W + x]) vals.push(fieldAt(x / s, y / s))
    if (vals.length) quant = Float32Array.from(vals).sort()
    const qOf = (p: number) => {
      if (!quant) return -0.42 + p * 1.85
      const k = Math.min(1, Math.max(0, p)) * (quant.length - 1)
      const i = Math.floor(k)
      const v = quant[i] + (quant[Math.min(quant.length - 1, i + 1)] - quant[i]) * (k - i)
      return v - 0.12 + 0.14 * p
    }
    const img = ctx.createImageData(W, H)
    const out = new Uint32Array(img.data.buffer)
    const t0 = performance.now()
    let raf = 0
    const PX = 0x00ffffff
    let y0 = H, y1 = -1
    for (let y = 0; y < H; y++) {
      const row = y * W
      let any = false
      for (let x = 0; x < W; x++) if (g[row + x] || h[row + x] >= 4) { any = true; break }
      if (any) { if (y < y0) y0 = y; y1 = y }
    }

    const frame = () => {
      const w = window as unknown as { __burnT?: number }
      const t = w.__burnT ?? (intro.active ? intro.t - BEATS.burnStart : (performance.now() - t0) / 1000)
      const u = Math.min(1, t / len)
      const p = 0.3 * ease(u) + 0.7 * u
      const after = t <= len ? 1 : Math.exp(-(t - len) / 0.5)
      out.fill(0)
      const q = qOf(p)
      for (let y = y0; y <= y1; y++) {
        const yc = y / s
        for (let x = 0; x < W; x++) {
          const i = y * W + x
          const gv = g[i]
          const fv = h[i]
          if (!gv && fv < 4) continue
          const xc = x / s
          const e = fieldAt(xc, yc) - q
          let a = 0
          if (gv) {
            if (e < 0) a = gv
            else if (e < 0.09) a = gv * 0.3 * (1 - e / 0.09)
          }
          const edge = Math.exp(-(e * e) / 0.0009)
          let glow = (fv / 255) * edge * 1.5
          if (e > 0 && e < 0.12 && !gv) {
            const hsh = Math.sin(x * 12.9898 + y * 78.233 + Math.floor(t * 14) * 3.7) * 43758.5453
            if (hsh - Math.floor(hsh) > 0.985) glow = Math.max(glow, 0.65)
          }
          if (e < 0) glow *= after
          glow *= 1 - smooth(0.9, 1, u)
          a = Math.max(a, Math.min(1, glow) * 255)
          if (a > 0) out[i] = ((a | 0) << 24) | PX
        }
      }
      ctx.putImageData(img, 0, 0)
      if (t >= len) { clearBurnLayers(); onDone(); return }
      raf = requestAnimationFrame(frame)
    }
    frame()
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <canvas ref={ref} className="pf-burnfx" aria-hidden="true" />
}
