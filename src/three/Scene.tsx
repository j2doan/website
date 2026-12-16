import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../store/useAppStore'
import { CenterStage } from './regions/EmergenceRegion'
import { OrbitGallery } from './regions/GalleryRegion'
import { GridWave } from './systems/GridWave'
import { GridMatrix } from './systems/GridMatrix'
import { SkillsRing } from './systems/SkillsRing'
import { ReflectiveFloor } from './systems/ReflectiveFloor'
import { LightingState } from './LightingState'
import { CameraRig } from './CameraController'
import { EffectStack } from './fx/EffectStack'
import { AdaptiveQuality } from './AdaptiveQuality'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { usePlainLayout } from '../ui/usePlainLayout'
import { ExperienceSkyTitle } from '../ui/pages/experience/ExperienceSkyTitle'
import { SpellBook } from './systems/SpellBook'
import { ExperienceStarSky } from '../ui/pages/experience/ExperienceStarSky'
import { Lanyard } from './fx/Lanyard'

function SceneReady({ onReady }: { onReady: () => void }) {
  const notified = useRef(false)
  useFrame(() => {
    if (notified.current) return
    notified.current = true
    onReady()
  })
  return null
}

function SectionWarmup() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const introPlaying = useAppStore((s) => s.introPlaying)
  const loadPhase = useAppStore((s) => s.loadPhase)
  useEffect(() => {
    if (introPlaying || loadPhase !== 'access') return
    if (import.meta.env.DEV && (window as unknown as { __noWarm?: boolean }).__noWarm) return
    let cancelled = false
    const run = () => {
      if (cancelled) return
      const hidden: THREE.Object3D[] = []
      scene.traverse((o) => {
        if (!o.visible) { o.visible = true; hidden.push(o) }
      })
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })
      const prev = gl.getRenderTarget()
      gl.setRenderTarget(rt)
      try {
        void gl.compileAsync(scene, camera).catch(() => undefined).then(() => {
          rt.dispose()
          const mats = new Set<THREE.Material>()
          scene.traverse((o) => {
            const m = (o as THREE.Mesh).material
            if (Array.isArray(m)) m.forEach((x) => mats.add(x))
            else if (m) mats.add(m)
          })
          const list = [...mats]
          const slice = () => {
            if (cancelled) return
            for (let k = 0; k < 2 && list.length; k++) {
              const pr = (gl.properties.get(list.pop()!) as { currentProgram?: { getUniforms(): unknown; getAttributes(): unknown } }).currentProgram
              try { pr?.getUniforms(); pr?.getAttributes() } catch { }
            }
            if (list.length) window.setTimeout(() => ('requestIdleCallback' in window ? window.requestIdleCallback(slice) : slice()), 30)
          }
          slice()
        })
      } catch { }
      finally {
        gl.setRenderTarget(prev)
        hidden.forEach((o) => { o.visible = false })
      }
    }
    const id = window.setTimeout(() => ('requestIdleCallback' in window ? window.requestIdleCallback(run, { timeout: 1500 }) : run()), 1200)
    return () => { cancelled = true; window.clearTimeout(id) }
  }, [gl, scene, camera, introPlaying, loadPhase])
  return null
}

export function Scene({ onReady }: { onReady: () => void }) {
  const quality = useAppStore((s) => s.quality)
  const cap = quality.dpr
  const [dpr, setDpr] = useState(cap)
  const section = useAppStore((s) => s.section)
  const live = useAppStore((s) => s.loadPhase === 'access' && !s.introPlaying)
  const hidden = usePlainLayout() && section !== 'profile' && live

  return (
    <Canvas
      frameloop={hidden ? 'never' : 'always'}
      dpr={dpr}
      camera={{ fov: 45, near: 0.1, far: 300, position: [0, 0.6, 14] }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      onCreated={({ scene, gl }) => {
        if (import.meta.env.DEV) (window as unknown as { __gl: THREE.WebGLRenderer }).__gl = gl
        if (import.meta.env.DEV) Object.assign(window, { __scene: scene, __THREE: THREE })
        scene.background = new THREE.Color('#020308')
        scene.fog = new THREE.FogExp2('#020308', 0.011)
      }}
    >
      <CenterStage />
      <OrbitGallery />
      <GridMatrix />
      <GridWave />
      <ExperienceStarSky />
      <ExperienceSkyTitle />
      <SpellBook />
      <SkillsRing />
      <Lanyard />
      <ReflectiveFloor />
      <LightingState />
      <CameraRig />
      <EffectStack />
      <AdaptiveQuality dpr={dpr} cap={cap} onDpr={setDpr} />
      <SectionWarmup />
      <SceneReady onReady={onReady} />
    </Canvas>
  )
}
