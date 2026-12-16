export type NavPosition = 'right' | 'left' | 'top' | 'bottom'
const NAV_POSITION: NavPosition = 'top'

export const Experiments = {
  navPosition: NAV_POSITION,
} as const
