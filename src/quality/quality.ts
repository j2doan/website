export type QualityTier = 'high' | 'medium' | 'low'

export interface QualitySettings {
  tier: QualityTier
  dpr: number
  bloom: boolean
  reducedMotion: boolean
}

export function detectQuality(): QualitySettings {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = navigator.hardwareConcurrency ?? 8
  const memory = nav.deviceMemory ?? 8
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const mobile = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent)

  let tier: QualityTier = 'high'
  if (mobile || reducedMotion || cores <= 4 || memory <= 4) tier = 'low'
  else if (cores <= 6 || memory <= 6) tier = 'medium'

  switch (tier) {
    case 'low':
      return {
        tier,
        dpr: 1,
        bloom: false,
        reducedMotion,
      }
    case 'medium':
      return {
        tier,
        dpr: 1.25,
        bloom: true,
        reducedMotion,
      }
    default:
      return {
        tier,
        dpr: 1.5,
        bloom: true,
        reducedMotion,
      }
  }
}
