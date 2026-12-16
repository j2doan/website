export const motionClock = {
  t: 0,
  orbitT: 0,
  orbitRate: 1,
}

export function advanceMotionClock(dt: number, paused: boolean, detail = false): void {
  const d = Math.min(dt, 0.1)
  if (!paused) motionClock.t += d
  motionClock.orbitRate = detail ? 0 : 1
  if (!paused) motionClock.orbitT += d * motionClock.orbitRate
}
