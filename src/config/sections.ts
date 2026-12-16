export type SectionId =
  | 'profile'
  | 'education'
  | 'publications'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'linktree'

export interface SectionDef {
  id: SectionId
  title: string
  navLabel?: string
  subtitle: string
  kineticWord_top: string
  kineticWord_bottom: string
  camera: {
    position: [number, number, number]
    target: [number, number, number]
    fov: number
    roll?: number
    viewShift?: [number, number]
  }
  visual: {
    ambient: number
    keyColor: string
    keyPosition: [number, number, number]
    keyIntensity: number
    fog: number
    bg: string
  }
}

export const DEFAULT_CAMERAS: Record<SectionId, SectionDef['camera']> = {
  profile: { position: [0, -1.8, 8.6], target: [0, 1.9, 0], fov: 46, roll: 0.03 },
  education: { position: [3.2, -1.2, 8.5], target: [0, 1.6, 0], fov: 42, roll: 0.04, viewShift: [-170, 0] },
  publications: { position: [0.9, 3.5, 3.1], target: [0.2, 3.0, 0], fov: 42, roll: -0.05, viewShift: [-540, 0] },
  experience: { position: [2.6, 5.0, -6.8], target: [-1.6, 3.4, 1.0], fov: 40 },
  projects: { position: [0, 12.5, 3.0], target: [0, 0, -0.4], fov: 50, viewShift: [400, 0] },
  skills: { position: [-1.6, 1.6, 9.2], target: [3.4, 1.9, 0], fov: 46 },
  linktree: { position: [5, 0.785, 3], target: [2.5, 1.185, 0.6], fov: 30 },
}

export const LINKTREE_BADGE_CAMERA: SectionDef['camera'] = { position: [1.974, 3.4, 6.207], target: [-1.628, 3.3, 1.161], fov: 32.8, roll: 0, viewShift: [222.9, 204.2] }
export const LINKTREE_BADGE_PHONE_CAMERA: SectionDef['camera'] = { position: [0, 1.9, 7.5], target: [0, 1.7, 0], fov: 34 }
export const SKILLS_PHONE_CAMERA: SectionDef['camera'] = { position: [0, 0.6, 14], target: [0, -0.6, 0], fov: 46 }

export const SECTIONS: SectionDef[] = [
  {
    id: 'profile',
    title: 'PROFILE',
    navLabel: 'Profile',
    subtitle: 'About me.',
    kineticWord_top: '                                    DATA',
    kineticWord_bottom: '                                    SCIENCE',
    camera: { position: [0, 0.7, 10.5], target: [0, 2.6, 0], fov: 40 },
    visual: {
      ambient: 0.42,
      keyColor: '#bdbdbd',
      keyPosition: [3, 4, 5],
      keyIntensity: 1.5,
      fog: 0.011,
      bg: '#070707',
    },
  },
  {
    id: 'education',
    title: 'EDUCATION',
    navLabel: 'Edu',
    subtitle: 'Academic background.',
    kineticWord_top: '',
    kineticWord_bottom: '',
    camera: { position: [6.0, 2.4, 6.5], target: [0, 2.5, 0], fov: 45 },
    visual: {
      ambient: 0.34,
      keyColor: '#969696',
      keyPosition: [-4, 3, 4],
      keyIntensity: 1.3,
      fog: 0.012,
      bg: '#0b0b0b',
    },
  },
  {
    id: 'publications',
    title: 'PUBLICATIONS',
    navLabel: 'Papers',
    subtitle: 'Research and papers.',
    kineticWord_top: '',
    kineticWord_bottom: 'RESEARCH',
    camera: { position: [8.3, 4.2, 3.4], target: [0, 2.5, 0], fov: 47 },
    visual: {
      ambient: 0.32,
      keyColor: '#8a8a8a',
      keyPosition: [-2, 5, 3],
      keyIntensity: 1.4,
      fog: 0.0125,
      bg: '#111111',
    },
  },
  {
    id: 'experience',
    title: 'EXPERIENCE',
    navLabel: 'Work',
    subtitle: 'Career history.',
    kineticWord_top: '',
    kineticWord_bottom: 'CAREER',
    camera: { position: [6.1, 2.0, 4.6], target: [-0.8, 2.5, 0], fov: 46 },
    visual: {
      ambient: 0.36,
      keyColor: '#a8a8a8',
      keyPosition: [5, 2, -3],
      keyIntensity: 1.45,
      fog: 0.0115,
      bg: '#080808',
    },
  },
  {
    id: 'projects',
    title: 'PROJECTS',
    navLabel: 'Builds',
    subtitle: 'A collection of interests.',
    kineticWord_top: '',
    kineticWord_bottom: '                                      CREATIVE',
    camera: { position: [0, 3.8, 9.4], target: [0, 1.8, 0], fov: 50 },
    visual: {
      ambient: 0.4,
      keyColor: '#c2c2c2',
      keyPosition: [0, 6, 0],
      keyIntensity: 1.6,
      fog: 0.01,
      bg: '#090909',
    },
  },
  {
    id: 'skills',
    title: 'SKILLS',
    navLabel: 'Skills',
    subtitle: 'Core proficiencies.',
    kineticWord_top: '',
    kineticWord_bottom: '                                                                             ABILITY',
    camera: { position: [-5.6, 2.4, 4.1], target: [0.8, 2.6, 0], fov: 45 },
    visual: {
      ambient: 0.35,
      keyColor: '#999999',
      keyPosition: [4, 3, 2],
      keyIntensity: 1.5,
      fog: 0.0115,
      bg: '#101010',
    },
  },
  {
    id: 'linktree',
    title: 'LINK TREE',
    navLabel: 'Links',
    subtitle: 'Stay connected.',
    kineticWord_top: '',
    kineticWord_bottom: '                                                      NETWORK',
    camera: { position: [-3.6, 1.2, 7.0], target: [0, 2.5, 0], fov: 41 },
    visual: {
      ambient: 0.46,
      keyColor: '#e0e0e0',
      keyPosition: [2, 3, 5],
      keyIntensity: 1.3,
      fog: 0.0105,
      bg: '#070707',
    },
  },
]

export const SECTION_ORDER: SectionId[] = SECTIONS.map((s) => s.id)

export function formatSectionIndex(position: number): string {
  return String(position).padStart(2, '0')
}
