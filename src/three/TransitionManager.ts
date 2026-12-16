import * as THREE from 'three'
import { projects } from '../content/projects'
import { SECTION_ORDER, useAppStore } from '../store/useAppStore'
import { scrollState } from '../scroll/scroll'
import { orbitState } from './regions/positions'
import { runLocked } from './transitionLock'

export function transitionToSection(index: number): void {
  useAppStore.getState().setView('overview')
  useAppStore.getState().setSection(SECTION_ORDER[index])
  scrollState.target = index / (SECTION_ORDER.length - 1)
}

export function openProject(projectId: string): void {
  const row = document.activeElement?.closest?.('[data-project-id]')
  const openerId = row?.getAttribute('data-project-id') ?? null
  runLocked(() => {
    projectNav.openerId = openerId
    projectNav.kind = 'open'
    useAppStore.getState().setView('detail', projectId)
  })
}

export const projectNav: { kind: 'open' | 'step'; openerId: string | null; restoring: boolean } = {
  kind: 'open',
  openerId: null,
  restoring: false,
}

const STEP_LOCK_MS = 450
let stepLockedUntil = 0

export function stepProject(dir: 1 | -1): void {
  const { view, activeProjectId, setView } = useAppStore.getState()
  if (view !== 'detail' || Date.now() < stepLockedUntil) return
  const sorted = [...projects].sort((a, b) => a.position - b.position)
  const i = sorted.findIndex((p) => p.id === activeProjectId)
  if (i < 0) return
  stepLockedUntil = Date.now() + STEP_LOCK_MS
  projectNav.kind = 'step'
  setView('detail', sorted[(i + dir + sorted.length) % sorted.length].id)
}

export const DETAIL_FOV = 38

export function detailPoseInto(i: number, position: THREE.Vector3, target: THREE.Vector3): void {
  const x = orbitState.positions[i * 3] ?? 4
  const y = orbitState.positions[i * 3 + 1] ?? 0
  const z = orbitState.positions[i * 3 + 2] ?? 4
  const len = Math.hypot(x, y, z) || 1
  target.set(x, y, z)
  position.set(x + (x / len) * 3.0, y + (y / len) * 3.0 + 0.2, z + (z / len) * 3.0)
}
