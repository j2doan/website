import type * as THREE from 'three'
import { BEATS, easeInOutSine, easeOutCubic, ramp } from './introClock'

type V = readonly [number, number, number]
const A0: V = [0, -9.5, 64]
const A0T: V = [0, -2, 0]
const FOV_A0 = 72
const ROLL_A0 = 0.07
export const PUSH = 0.07
export const FOV_PUSH = -2.5

export const introCam = { fov: 45, roll: 0 }

export function introPoseInto(
  t: number,
  pos: THREE.Vector3,
  target: THREE.Vector3,
  livePos: THREE.Vector3,
  liveTgt: THREE.Vector3,
  liveFov: number,
  liveRoll: number,
): void {
  const px = livePos.x + (liveTgt.x - livePos.x) * PUSH
  const py = livePos.y + (liveTgt.y - livePos.y) * PUSH
  const pz = livePos.z + (liveTgt.z - livePos.z) * PUSH
  const pf = liveFov + FOV_PUSH
  if (t < BEATS.figStart) {
    const k = easeInOutSine(ramp(t, 0, BEATS.figStart))
    pos.set(A0[0] + (px - A0[0]) * k, A0[1] + (py - A0[1]) * k, A0[2] + (pz - A0[2]) * k)
    target.set(A0T[0] + (liveTgt.x - A0T[0]) * k, A0T[1] + (liveTgt.y - A0T[1]) * k, A0T[2] + (liveTgt.z - A0T[2]) * k)
    introCam.fov = FOV_A0 + (pf - FOV_A0) * k
    introCam.roll = ROLL_A0 * (1 - k) + liveRoll * k
  } else {
    const k = easeOutCubic(ramp(t, BEATS.figStart, BEATS.figEnd))
    pos.set(px + (livePos.x - px) * k, py + (livePos.y - py) * k, pz + (livePos.z - pz) * k)
    target.copy(liveTgt)
    introCam.fov = pf + (liveFov - pf) * k
    introCam.roll = liveRoll
  }
}
