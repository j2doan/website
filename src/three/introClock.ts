import { useAppStore, type LoadPhase } from '../store/useAppStore'

export const BEATS = {
  gridStart: 0.4,
  gridEnd: 2.4,
  figStart: 2.4,
  figEnd: 3.9,
  orbStart: 2.5,
  orbStep: 0.1,
  orbDur: 0.45,
  titleAt: 3.9,
  burnStart: 2.65,
  // sigStart must equal burnStart (the pen starts with the headline burn sweep); SIG_LEN is derived from BURN_LEN.
  sigStart: 2.65,
  navStart: 2.65,
  uiStart: 3.95,
  panelAt: 3.95,
  end: 4.0,
} as const

export const BURN_LEN = BEATS.figEnd - BEATS.burnStart
export const SIG_LEN = BURN_LEN
export const FINISHED = 1000
const SKIP_RATE = 24
export type IntroMode = 'full' | 'plain'

export const intro = {
  mode: 'plain' as IntroMode,
  active: false,
  skipped: false,
  t: FINISHED,
  rate: 1,
  hold: false,
}

let finishPending = false
let lastPhase: LoadPhase | null = null

function chooseMode(): IntroMode {
  if (useAppStore.getState().quality.reducedMotion) return 'plain'
  return 'full'
}

function prepare() {
  intro.mode = chooseMode()
  intro.t = intro.mode === 'plain' ? FINISHED : 0
  intro.rate = 1
  intro.skipped = false
  intro.active = false
  document.documentElement.dataset.introMode = intro.mode
}
prepare()

if (import.meta.env.DEV) {
  ;(window as unknown as { __intro: typeof intro }).__intro = intro
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const ramp = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
export const smooth = (x: number) => x * x * (3 - 2 * x)
export const easeOutCubic = (x: number) => 1 - (1 - x) ** 3
export const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
export const easeInOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2
export const easeOutBack = (x: number) => {
  const c = 2.2
  return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
}

function phaseAt(t: number): LoadPhase {
  return t < BEATS.figStart ? 'chaos' : t < BEATS.uiStart ? 'formation' : 'access'
}

export function beginIntro() {
  if (intro.mode === 'plain') return
  intro.active = true
  intro.skipped = false
  finishPending = false
  lastPhase = null
  document.documentElement.style.setProperty('--nav-p', '0')
  useAppStore.setState({ introPlaying: true })
}

export function skipIntro() {
  if (!intro.active) {
    finishIntro()
    return
  }
  intro.skipped = true
}

function finishIntro() {
  intro.active = false
  intro.skipped = false
  intro.t = FINISHED
  finishPending = false
  const style = document.documentElement.style
  for (const name of ['--u', '--nav-p']) style.removeProperty(name)
  useAppStore.setState({ introPlaying: false, loadPhase: 'access' })
}

export function advanceIntro(dt: number, paused: boolean) {
  if (!intro.active) return
  if (finishPending) {
    finishIntro()
    return
  }
  if (intro.hold) {
  } else if (intro.skipped) intro.t += Math.min(dt, 0.1) * SKIP_RATE
  else if (!paused) intro.t += Math.min(dt, 0.1) * intro.rate
  if (intro.t >= BEATS.end) {
    intro.t = BEATS.end
    finishPending = true
  }
  const t = intro.t

  const phase = phaseAt(t)
  if (phase !== lastPhase) {
    lastPhase = phase
    useAppStore.getState().setLoadPhase(phase)
  }

  const style = document.documentElement.style
  style.setProperty('--u', String(Math.max(0, t - BEATS.uiStart)))
  style.setProperty('--nav-p', String(intro.skipped ? 1 : smooth(ramp(t, BEATS.navStart, BEATS.figEnd))))
}

