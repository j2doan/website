import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAppStore } from '../../store/useAppStore'
import { BEATS, FINISHED, intro, ramp, smooth } from '../introClock'
import { AmbienceEffect } from './Ambience'

export function EffectStack() {
  const quality = useAppStore((s) => s.quality)
  const multisampling = quality.tier === 'high' ? 4 : 0
  const bloomRef = useRef<{ intensity: number } | null>(null)
  const vigRef = useRef<{ offset: number; darkness: number } | null>(null)
  const ambience = useMemo(() => (quality.tier !== 'low' ? new AmbienceEffect() : null), [quality.tier])
  const state = useRef({ focus: 0 })

  useFrame((_, dt) => {
    if (bloomRef.current) {
      bloomRef.current.intensity = intro.mode === 'plain' ? 0.7 : 0.7 * (0.35 + 0.65 * smooth(ramp(intro.t, BEATS.figStart, BEATS.figEnd)))
    }
    const s = state.current
    const k = 1 - Math.exp(-Math.min(dt, 0.1) / 0.13)
    const { view, section } = useAppStore.getState()
    const done = intro.t >= FINISHED
    const target = !done ? 0 : view === 'detail' ? 1 : section === 'profile' ? 0 : 0.6
    s.focus += (target - s.focus) * k
    if (vigRef.current) {
      vigRef.current.darkness = 0.85 + 0.12 * s.focus
      vigRef.current.offset = 0.3 - 0.07 * s.focus
    }
    if (ambience) {
      ambience.set('uDim', 0.16 * s.focus)
    }
  })
  return (
    <EffectComposer multisampling={multisampling}>
      {quality.bloom ? <Bloom ref={bloomRef as never} intensity={0.7} luminanceThreshold={0.18} mipmapBlur /> : <></>}
      <Vignette ref={vigRef as never} offset={0.3} darkness={0.85} />
      {ambience ? <primitive object={ambience} /> : <></>}
    </EffectComposer>
  )
}
