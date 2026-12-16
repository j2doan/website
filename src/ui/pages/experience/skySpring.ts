export const skySpring = { s: 0, v: 0, target: 0, last: -1, yaw: 0 }
const OMEGA = 8.5
const ZETA = 0.85

export function stepSky(dt: number, idx: number, count: number, snap: boolean): void {
  const k = skySpring
  if (k.last < 0 || snap) {
    if (k.last !== idx) k.target = idx + count * Math.round((k.target - idx) / count)
    if (k.last < 0) k.target = idx
    if (snap) { k.s = k.target; k.v = 0 }
    k.last = idx
    return
  }
  if (idx !== k.last) {
    k.target = idx + count * Math.round((k.target - idx) / count)
    k.last = idx
  }
  const n = Math.max(1, Math.ceil(dt / 0.008))
  const h = dt / n
  for (let i = 0; i < n; i++) {
    k.v += (OMEGA * OMEGA * (k.target - k.s) - 2 * ZETA * OMEGA * k.v) * h
    k.s += k.v * h
  }
}
