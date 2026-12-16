import type { SectionId } from './sections'

export const JOINT_NAMES = [
  'pelvis', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR',
  'shoulderL', 'elbowL', 'wristL', 'shoulderR', 'elbowR', 'wristR',
  'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR',
] as const
export type JointName = (typeof JOINT_NAMES)[number]

export type LookMode = 'camera' | 'off'
export interface PoseDef {
  bend?: number
  yaw?: number
  look: LookMode
  joints?: Partial<Record<JointName, readonly [number, number, number]>>
}

export const POSES = {
  rest: { look: 'off' },
  welcome: { bend: 1.1, look: 'camera' },
  standturn2: { look: 'off', joints: { neck: [0, -0.08, 0], head: [0, -0.18, 0] } },
  openlow: { look: 'off', joints: { shoulderL: [0, 0, -0.2], shoulderR: [0, 0, 0.2], elbowL: [-0.05, 0, 0], elbowR: [-0.05, 0, 0] } },
  overlook: { look: 'off' },
  lookcam: { look: 'camera' },
  present: { look: 'camera', yaw: 0.5, joints: { shoulderR: [0, 1.2, 0], elbowR: [0, 0.1, 0] } },
  handflair: { look: 'off', joints: { neck: [0, 0.05, 0.05], head: [-0.04, 0.16, 0.1], shoulderL: [0, 0, -0.3], elbowL: [-0.1, 0, 0] } },
} as const satisfies Record<string, PoseDef>

export type PoseName = keyof typeof POSES

export const SECTION_POSE: Record<SectionId, PoseName> = {
  profile: 'welcome',
  education: 'openlow',
  publications: 'standturn2',
  experience: 'overlook',
  projects: 'lookcam',
  skills: 'present',
  linktree: 'handflair',
}

export const poseOverride: { name: PoseName | null } = { name: null }

export const poseForSection = (section: SectionId): PoseName => poseOverride.name ?? SECTION_POSE[section]

const NJ = JOINT_NAMES.length
export const POSE_LEN = NJ * 3 + 3
const compiled = new Map<PoseName, Float32Array>()
export function compiledPose(name: PoseName): Float32Array {
  let a = compiled.get(name)
  if (!a) {
    const def: PoseDef = POSES[name]
    a = new Float32Array(POSE_LEN)
    for (const [j, r] of Object.entries(def.joints ?? {})) a.set(r, JOINT_NAMES.indexOf(j as JointName) * 3)
    a[NJ * 3] = def.bend ?? 0
    a[NJ * 3 + 1] = def.yaw ?? 0
    a[NJ * 3 + 2] = def.look === 'camera' ? 1 : 0
    compiled.set(name, a)
  }
  return a
}

if (import.meta.env.DEV) {
  Object.assign(window, {
    __pose: {
      names: Object.keys(POSES),
      set: (n: PoseName | null) => { poseOverride.name = n },
    },
  })
}
