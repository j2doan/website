import { skills as groups } from '../../content/skills'

export const WIN_DESK = { w: 1536, h: 960 }
export const WIN_PHONE = { w: 720, h: 980 }
const MONO = (w: number, px: number) => `${w} ${px}px "IBM Plex Mono", Consolas, monospace`
const BAR = 64

type Line = { text: string; kind: 'head' | 'out' | 'blank' | 'end'; names?: string[]; prefix?: string }
export interface WinLayout {
  font: number
  lineH: number
  pad: number
  lines: Line[]
  total: number
  slots: { x: number; y: number; w: number; h: number }[]
  ys: number[]
}

function rows(ctx: CanvasRenderingContext2D, names: string[], maxW: number): string[][] {
  const out: string[][] = [[]]
  for (const n of names) {
    const cur = out[out.length - 1]
    const text = '> ' + [...cur, n].join('  ')
    if (ctx.measureText(text).width > maxW && cur.length) out.push([n])
    else cur.push(n)
  }
  return out
}

export function layoutWindow(ctx: CanvasRenderingContext2D, size: { w: number; h: number }, minPx: number, pad0: number): WinLayout {
  for (const [lh, pk] of [[1.32, 1], [1.18, 1], [1.18, 0.5]]) for (let font = 36; font >= minPx; font -= 2) {
    const pad = Math.round(pad0 * pk)
    ctx.font = MONO(500, font)
    const lineH = Math.round(font * lh)
    const lines: Line[] = []
    groups.forEach((g, gi) => {
      lines.push({ text: `# ${g.title.toLowerCase()}`, kind: 'head' })
      rows(ctx, g.items, size.w - 2 * pad).forEach((r, k) => lines.push({ text: (k === 0 ? '> ' : '  ') + r.join('  '), kind: 'out', names: r, prefix: k === 0 ? '> ' : '  ' }))
      if (gi < groups.length - 1) lines.push({ text: '', kind: 'blank' })
    })
    lines.push({ text: '', kind: 'blank' })
    lines.push({ text: 'PS C:\\skills> ', kind: 'end' })
    if (BAR + 24 + lines.length * lineH + 20 <= size.h || (pk < 1 && font - 2 < minPx)) return finish(ctx, size, font, lineH, pad, lines)
  }
  return finish(ctx, size, minPx, Math.round(minPx * 1.32), pad0, [])
}

function finish(ctx: CanvasRenderingContext2D, size: { w: number; h: number }, font: number, lineH: number, pad: number, lines: Line[]): WinLayout {
  ctx.font = MONO(500, font)
  const slots: WinLayout['slots'] = []
  const ys: number[] = []
  let total = 0
  let y = BAR + 24 + lineH * 0.8
  lines.forEach((l) => {
    ys.push(y)
    total += l.text.length
    if (l.names) {
      let pre = l.prefix as string
      for (const n of l.names) {
        const x0 = pad + ctx.measureText(pre).width
        const w = ctx.measureText(n).width
        slots.push({ x: x0 + w / 2, y: y - font * 0.3, w, h: lineH * 0.8 })
        pre += n + '  '
      }
    }
    y += lineH
  })
  void size
  return { font, lineH, pad, lines, total, slots, ys }
}

export function paintWindow(ctx: CanvasRenderingContext2D, size: { w: number; h: number }, L: WinLayout, chars: number, cursor: boolean) {
  ctx.fillStyle = '#0c0c0c'
  ctx.fillRect(0, 0, size.w, size.h)
  ctx.strokeStyle = '#8a8a8a'
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, size.w - 6, size.h - 6)
  ctx.fillStyle = '#2b2b2b'
  ctx.fillRect(3, 3, size.w - 6, BAR)
  ctx.fillStyle = '#bdbdbd'
  for (let k = 0; k < 3; k++) {
    ctx.beginPath()
    ctx.arc(34 + k * 32, 3 + BAR / 2, 9, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#e0e0e0'
  ctx.font = MONO(500, 30)
  ctx.fillText('PS C:\\skills>', 150, 3 + BAR / 2 + 2)
  ctx.textBaseline = 'alphabetic'
  let left = chars
  let cx = L.pad
  let cy = L.ys[0] ?? BAR
  let any = false
  L.lines.forEach((l, i) => {
    if (left <= 0 && any) return
    const n = Math.min(left, l.text.length)
    if (n < 0) return
    ctx.font = MONO(l.kind === 'head' ? 500 : 700, L.font)
    ctx.fillStyle = l.kind === 'head' ? '#b0b0b0' : '#ffffff'
    const shown = l.text.slice(0, n)
    ctx.fillText(shown, L.pad, L.ys[i])
    cx = L.pad + ctx.measureText(shown).width
    cy = L.ys[i]
    any = true
    left -= l.text.length
  })
  if (cursor) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(cx + 4, cy - L.font * 0.82, L.font * 0.55, L.font * 0.95)
  }
}
