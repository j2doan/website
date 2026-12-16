const LOCK_DURATION_MS = 400

let lockedUntil = 0

export function acquireTransitionLock(): boolean {
  const now = Date.now()
  if (now < lockedUntil) return false
  lockedUntil = now + LOCK_DURATION_MS
  return true
}

export function transitionLockRemaining(): number {
  return Math.max(0, lockedUntil - Date.now())
}

let pending: (() => void) | null = null
let pendingTimer: number | undefined

export function runLocked(action: () => void): void {
  if (acquireTransitionLock()) {
    action()
    return
  }
  pending = action
  pendingTimer ??= window.setTimeout(() => {
    pendingTimer = undefined
    const fn = pending
    pending = null
    if (fn) runLocked(fn)
  }, transitionLockRemaining() + 10)
}
