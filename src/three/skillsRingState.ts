import { useSyncExternalStore } from 'react'
import { skills as groups } from '../content/skills'

export const SKILL_CARDS = groups.flatMap((g) => g.items.map((name) => ({ name, group: g.title })))
export const N = SKILL_CARDS.length
export const TIERS = 3
export const SLOTS = Math.ceil(N / TIERS)
export const slotOf = (i: number): number => Math.floor(i / TIERS) + (i % TIERS) / TIERS

export const ring = { drift: 0, off: 0, offT: 0, shown: 0, kbd: false, hover: -1, all: false, dragging: false, vel: 0, p: 0, live: false, gain: 1 }
const subs = new Set<() => void>()
export const focusIndex = (): number => ring.shown
const emit = () => subs.forEach((f) => f())
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f))
export const useFocusIndex = (): number => useSyncExternalStore(subscribe, focusIndex)

export function focusCard(i: number): void {
  let diff = slotOf(i) - (ring.drift + ring.off)
  diff -= Math.round(diff / SLOTS) * SLOTS
  ring.offT = ring.off + diff
  ring.shown = i
  emit()
}

export function stepRing(d: 1 | -1): void {
  const n = ring.shown + d
  if (n >= 0 && n < N) focusCard(n)
}

export function settleShown(): void {
  const pos = (((ring.drift + ring.off) % SLOTS) + SLOTS) % SLOTS
  let best = ring.shown
  let bd = Infinity
  for (let i = 0; i < N; i++) {
    let d = slotOf(i) - pos
    d -= Math.round(d / SLOTS) * SLOTS
    if (Math.abs(d) < bd) (bd = Math.abs(d)), (best = i)
  }
  if (best !== ring.shown) {
    ring.shown = best
    emit()
  }
}
