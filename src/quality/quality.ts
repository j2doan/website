export type QualityTier = 'high' | 'medium' | 'low'

export interface QualitySettings {
  tier: QualityTier
  dpr: number
  bloom: boolean
  reducedMotion: boolean
  software?: boolean
}

type GpuClass = 'integrated' | 'software' | 'unknown' | 'other'

function gpuClass(): GpuClass {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl') || c.getContext('experimental-webgl')) as WebGLRenderingContext | null
    if (!gl) return 'unknown'
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    if (!name) return 'unknown'
    if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(name)) return 'software'
    return /Intel.*(UHD|Iris|HD Graphics)/i.test(name) && !/Arc/i.test(name) ? 'integrated' : 'other'
  } catch {
    return 'unknown'
  }
}

export function tierSettings(tier: QualityTier, reducedMotion: boolean, software = false): QualitySettings {
  const deviceDpr = window.devicePixelRatio || 1
  switch (tier) {
    case 'low':
      return { tier, dpr: Math.min(1, deviceDpr), bloom: false, reducedMotion, software }
    case 'medium':
      return { tier, dpr: Math.min(1.25, deviceDpr), bloom: true, reducedMotion, software }
    default:
      return { tier, dpr: Math.min(1.5, deviceDpr), bloom: true, reducedMotion, software }
  }
}

export function rememberLowTier() {
  try { sessionStorage.setItem('quality-tier', 'low') } catch { }
}

export function detectQuality(): QualitySettings {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = navigator.hardwareConcurrency ?? 8
  const memory = nav.deviceMemory ?? 8
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const mobile = /Android|iPhone|iPad|iPod|Windows Phone/i.test(navigator.userAgent)
  const gpu = gpuClass()

  let tier: QualityTier = 'high'
  if (mobile || reducedMotion || cores <= 4 || memory <= 4) tier = 'low'
  else if (cores <= 6 || memory <= 6 || gpu === 'integrated' || gpu === 'unknown') tier = 'medium'

  try { if (sessionStorage.getItem('quality-tier') === 'low') tier = 'low' } catch { }
  if (import.meta.env.DEV) {
    const forced = (window as unknown as { __forceTier?: QualityTier }).__forceTier
    if (forced === 'low' || forced === 'medium' || forced === 'high') tier = forced
  }

  return tierSettings(tier, reducedMotion, gpu === 'software')
}
