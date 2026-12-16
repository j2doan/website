import * as THREE from 'three'
import { PROJECTS_INDEX, SECTION_CAMERAS } from './keyframes'
import { projects } from '../../content/projects'

export const orbitState = {
  positions: new Float32Array(0),
}

if (import.meta.env.DEV) (window as unknown as { __orbit: typeof orbitState }).__orbit = orbitState

export const floorState = {
  t: 0,
  w: 1440,
  h: 900,
  right: 1100,
  rows: [] as (HTMLElement | null)[],
  cam: null as THREE.Camera | null,
  arrive: 0,
}
export const LEDGER_PITCH = 0.108
export const ledgerPx = (i: number, w: number, h: number): [number, number] => [w * (0.345 + 0.011 * i), h * (0.5 + LEDGER_PITCH * (i - (projects.length - 1) / 2))]

// Mirrors OVERVIEW_FRAME_OFFSET in CameraController.tsx.
const FRAME_OFFSET = 2.0
const STAGGER = 0.04
export const ledgerCam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 200)
const _r = new THREE.Vector3()
const _t = new THREE.Vector3()
const _v = new THREE.Vector3()
const _w = new THREE.Vector3()

function syncLedgerCam(): void {
  const c = SECTION_CAMERAS[PROJECTS_INDEX]
  _t.copy(c.target).sub(c.position).normalize()
  _r.crossVectors(_t, ledgerCam.up).normalize()
  ledgerCam.position.copy(c.position).addScaledVector(_r, -FRAME_OFFSET)
  _t.copy(c.target).addScaledVector(_r, -FRAME_OFFSET)
  ledgerCam.fov = c.fov
  ledgerCam.aspect = floorState.w / floorState.h
  if (c.viewX || c.viewY) {
    const k = floorState.w / 1440
    ledgerCam.setViewOffset(floorState.w, floorState.h, c.viewX * k, c.viewY * k, floorState.w, floorState.h)
  } else ledgerCam.clearViewOffset()
  ledgerCam.updateProjectionMatrix()
  ledgerCam.lookAt(_t)
  ledgerCam.updateMatrixWorld()
}

function floorAtPx(x: number, y: number, out: THREE.Vector3, cam: THREE.Camera): THREE.Vector3 {
  _v.set((x / floorState.w) * 2 - 1, 1 - (y / floorState.h) * 2, 0.5).unproject(cam).sub(cam.position).normalize()
  const k = _v.y < -1e-4 ? -cam.position.y / _v.y : 0
  return out.copy(cam.position).addScaledVector(_v, k)
}

function ledgerWorld(i: number, out: THREE.Vector3, cam: THREE.Camera): THREE.Vector3 {
  const [x, y] = ledgerPx(i, floorState.w, floorState.h)
  return floorAtPx(x, y, out, cam)
}

function ensureOrbitState(count: number): void {
  if (orbitState.positions.length !== count * 3) {
    orbitState.positions = new Float32Array(count * 3)
  }
}

export function updateOrbits(time: number, count: number): void {
  ensureOrbitState(count)
  const step = (Math.PI * 2) / count
  for (let i = 0; i < count; i++) {
    const radius = 4.6 + (i % 2) * 0.7
    const y = 0.5 + (i % 3) * 0.75
    const angle = i * step + time * 0.08 + 0.4
    orbitState.positions[i * 3] = Math.cos(angle) * radius
    orbitState.positions[i * 3 + 1] = y
    orbitState.positions[i * 3 + 2] = Math.sin(angle) * radius
  }
  if (floorState.t <= 0) return
  syncLedgerCam()
  const p = orbitState.positions
  for (let i = 0; i < count; i++) {
    const u = Math.min(1, Math.max(0, floorState.t * (1 + STAGGER * (count - 1)) - i * STAGGER))
    const e = u * u * (3 - 2 * u)
    ledgerWorld(i, _t, ledgerCam)
    if (floorState.cam && floorState.arrive > 0) _t.lerp(ledgerWorld(i, _w, floorState.cam), floorState.arrive)
    p[i * 3] += (_t.x - p[i * 3]) * e
    p[i * 3 + 1] += (_t.y - p[i * 3 + 1]) * e
    p[i * 3 + 2] += (_t.z - p[i * 3 + 2]) * e
  }
}
