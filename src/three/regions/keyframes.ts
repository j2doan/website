import * as THREE from 'three'
import { DEFAULT_CAMERAS, SECTIONS, LINKTREE_BADGE_CAMERA, LINKTREE_BADGE_PHONE_CAMERA, SKILLS_PHONE_CAMERA } from '../../config/sections'
import { PLAIN_MQ } from '../../ui/usePlainLayout'

export interface SectionCameraPose {
  position: THREE.Vector3
  target: THREE.Vector3
  fov: number
  roll: number
  viewX: number
  viewY: number
}

const POSE_DEFS = SECTIONS.map((s) => s.camera)

export const SECTION_CAMERAS: SectionCameraPose[] = POSE_DEFS.map((def) => ({
  position: new THREE.Vector3(...def.position),
  target: new THREE.Vector3(...def.target),
  fov: def.fov,
  roll: def.roll ?? 0,
  viewX: 0,
  viewY: 0,
}))

export const PROJECTS_INDEX = SECTIONS.findIndex((s) => s.id === 'projects')
const floorMQs = typeof matchMedia === 'function' ? [matchMedia(PLAIN_MQ), matchMedia('(pointer: coarse)')] : []
export const floorLayout = (): boolean => !floorMQs.some((m) => m.matches)
export function subscribeFloorLayout(cb: () => void): () => void {
  floorMQs.forEach((m) => m.addEventListener('change', cb))
  return () => floorMQs.forEach((m) => m.removeEventListener('change', cb))
}
const FRAME_OFFSET = 2.0
function applyPoses(): void {
  const narrow = floorMQs.some((m) => m.matches)
  SECTIONS.forEach((s, i) => {
    let def = POSE_DEFS[i]
    if (i !== PROJECTS_INDEX || floorLayout()) def = DEFAULT_CAMERAS[s.id]
    if (narrow && s.id === 'skills') def = SKILLS_PHONE_CAMERA
    if (s.id === 'linktree') def = narrow ? LINKTREE_BADGE_PHONE_CAMERA : LINKTREE_BADGE_CAMERA
    const c = SECTION_CAMERAS[i]
    c.position.set(...def.position)
    c.target.set(...def.target)
    if (def !== POSE_DEFS[i]) {
      const dx = def.target[0] - def.position[0]
      const dz = def.target[2] - def.position[2]
      const k = FRAME_OFFSET / (Math.hypot(dx, dz) || 1)
      const rx = -dz
      const rz = dx
      c.position.x += rx * k
      c.position.z += rz * k
      c.target.x += rx * k
      c.target.z += rz * k
    }
    c.fov = def.fov
    c.roll = def.roll ?? 0
    c.viewX = narrow ? 0 : (def.viewShift?.[0] ?? 0)
    c.viewY = narrow ? 0 : (def.viewShift?.[1] ?? 0)
  })
}
applyPoses()
subscribeFloorLayout(applyPoses)

function ease(frac: number): number {
  return frac * frac * (3 - 2 * frac)
}

export function arcBetween(a: THREE.Vector3, b: THREE.Vector3, t: number, out: THREE.Vector3): void {
  const aa = Math.atan2(a.x, a.z)
  let d = Math.atan2(b.x, b.z) - aa
  d -= Math.PI * 2 * Math.round(d / (Math.PI * 2))
  const r = Math.hypot(a.x, a.z) + (Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z)) * t
  out.set(Math.sin(aa + d * t) * r, a.y + (b.y - a.y) * t, Math.cos(aa + d * t) * r)
}

export function sampleSectionPose(
  progress: number,
  position = new THREE.Vector3(),
  target = new THREE.Vector3(),
): SectionCameraPose {
  const p = Math.min(1, Math.max(0, progress))
  const scaled = p * (SECTION_CAMERAS.length - 1)
  const i = Math.min(SECTION_CAMERAS.length - 2, Math.floor(scaled))
  const e = ease(scaled - i)
  arcBetween(SECTION_CAMERAS[i].position, SECTION_CAMERAS[i + 1].position, e, position)
  target.lerpVectors(SECTION_CAMERAS[i].target, SECTION_CAMERAS[i + 1].target, e)
  const fov =
    SECTION_CAMERAS[i].fov +
    (SECTION_CAMERAS[i + 1].fov - SECTION_CAMERAS[i].fov) * ease(scaled - i)
  const roll =
    SECTION_CAMERAS[i].roll + (SECTION_CAMERAS[i + 1].roll - SECTION_CAMERAS[i].roll) * ease(scaled - i)
  const viewX = SECTION_CAMERAS[i].viewX + (SECTION_CAMERAS[i + 1].viewX - SECTION_CAMERAS[i].viewX) * e
  const viewY = SECTION_CAMERAS[i].viewY + (SECTION_CAMERAS[i + 1].viewY - SECTION_CAMERAS[i].viewY) * e
  return { position, target, fov, roll, viewX, viewY }
}

export interface SectionVisual {
  ambient: number
  keyColor: THREE.Color
  keyPosition: THREE.Vector3
  keyIntensity: number
  fog: number
  bg: THREE.Color
}

interface VisualDef {
  ambient: number
  keyColor: string
  keyPosition: [number, number, number]
  keyIntensity: number
  fog: number
  bg: string
}

const VISUAL_DEFS: VisualDef[] = SECTIONS.map((s) => s.visual)

export const SECTION_VISUALS: SectionVisual[] = VISUAL_DEFS.map((def) => ({
  ambient: def.ambient,
  keyColor: new THREE.Color(def.keyColor),
  keyPosition: new THREE.Vector3(...def.keyPosition),
  keyIntensity: def.keyIntensity,
  fog: def.fog,
  bg: new THREE.Color(def.bg),
}))

const _keyColor = new THREE.Color()
const _keyPosition = new THREE.Vector3()
const _bg = new THREE.Color()
const _visualResult: SectionVisualResult = {
  ambient: 0,
  keyColor: _keyColor,
  keyPosition: _keyPosition,
  keyIntensity: 0,
  fog: 0,
  bg: _bg,
}

export interface SectionVisualResult {
  ambient: number
  keyColor: THREE.Color
  keyPosition: THREE.Vector3
  keyIntensity: number
  fog: number
  bg: THREE.Color
}

export function sampleSectionVisual(progress: number): SectionVisualResult {
  const p = Math.min(1, Math.max(0, progress))
  const scaled = p * (SECTION_VISUALS.length - 1)
  const i = Math.min(SECTION_VISUALS.length - 2, Math.floor(scaled))
  const e = ease(scaled - i)
  const a = SECTION_VISUALS[i]
  const b = SECTION_VISUALS[i + 1]
  _visualResult.ambient = a.ambient + (b.ambient - a.ambient) * e
  _visualResult.keyColor.copy(a.keyColor).lerp(b.keyColor, e)
  _visualResult.keyPosition.copy(a.keyPosition).lerp(b.keyPosition, e)
  _visualResult.keyIntensity = a.keyIntensity + (b.keyIntensity - a.keyIntensity) * e
  _visualResult.fog = a.fog + (b.fog - a.fog) * e
  _visualResult.bg.copy(a.bg).lerp(b.bg, e)
  return _visualResult
}
