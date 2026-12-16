import { create } from 'zustand'
import { detectQuality, tierSettings, type QualitySettings, type QualityTier } from '../quality/quality'
import { SECTION_ORDER, type SectionId } from '../config/sections'

export type LoadPhase = 'void' | 'chaos' | 'formation' | 'activation' | 'access'
export type View = 'overview' | 'detail'

export interface AppState {
  loadPhase: LoadPhase
  section: SectionId
  view: View
  activeProjectId: string | null
  quality: QualitySettings
  hoveredProjectId: string | null
  motionPaused: boolean
  introPlaying: boolean
  linktreeQr: 'linkedin' | 'github' | null
  setLinktreeQr: (v: 'linkedin' | 'github' | null) => void
  qrOpen: 'linkedin' | 'github' | null
  setQrOpen: (v: 'linkedin' | 'github' | null) => void
  setHoveredProjectId: (id: string | null) => void
  toggleMotionPaused: () => void
  setTier: (tier: QualityTier) => void
  setLoadPhase: (phase: LoadPhase) => void
  setSection: (section: SectionId) => void
  setView: (view: View, projectId?: string | null) => void
}

const initialQuality = detectQuality()

export const useAppStore = create<AppState>()((set) => ({
  loadPhase: 'void',
  section: 'profile',
  view: 'overview',
  activeProjectId: null,
  quality: initialQuality,
  hoveredProjectId: null,
  motionPaused: initialQuality.reducedMotion,
  introPlaying: false,
  linktreeQr: 'linkedin',
  setLinktreeQr: (linktreeQr) => set({ linktreeQr }),
  qrOpen: null,
  setQrOpen: (qrOpen) => set({ qrOpen }),
  setHoveredProjectId: (hoveredProjectId) => set({ hoveredProjectId }),
  toggleMotionPaused: () => set((s) => ({ motionPaused: !s.motionPaused })),
  setTier: (tier) => set((s) => (s.quality.tier === tier ? s : { quality: tierSettings(tier, s.quality.reducedMotion, s.quality.software) })),
  setLoadPhase: (loadPhase) => set({ loadPhase }),
  setSection: (section) =>
    set((state) =>
      state.view === 'detail'
        ? { section }
        : { section, view: 'overview', activeProjectId: null, hoveredProjectId: null },
    ),
  setView: (view, projectId = null) => set({ view, activeProjectId: projectId, hoveredProjectId: null }),
}))

export { SECTION_ORDER }
export type { SectionId }

if (import.meta.env.DEV) (window as unknown as { __setTier: (t: QualityTier) => void }).__setTier = (t) => useAppStore.getState().setTier(t)
