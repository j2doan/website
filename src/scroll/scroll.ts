export const scrollState = {
  target: 0,
  current: 0,
  sectionIndex: 0,
}

export const scrollJump = { active: false, from: 0, to: 0, u: 0, e: 0, dur: 1 }

export function visualProgress(): number {
  return scrollJump.active ? scrollState.target : scrollState.current
}
