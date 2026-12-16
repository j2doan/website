import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import { motionClock } from '../motionClock'
import { BEATS, easeInOutSine, intro, ramp } from '../introClock'

const VERTEX_SHADER = `
uniform float uTime;
uniform float uRise;
varying float vWave;
varying float vDistance;

void main() {
  vec3 p = position;
  float wave = sin(p.x * 0.11 + uTime * 0.36) * 0.7
             + sin(p.z * 0.17 - uTime * 0.29) * 0.55
             + sin((p.x - p.z) * 0.07 + uTime * 0.18) * 0.42
             + cos((p.x + p.z) * 0.045 - uTime * 0.23) * 0.35;
  wave *= uRise;
  p.y += wave;
  vWave = wave;
  vDistance = length(p.xz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`

const FRAGMENT_SHADER = `
uniform float uReach;
uniform float uFront;
varying float vWave;
varying float vDistance;

void main() {
  float woken = 1.0 - smoothstep(uReach - 30.0, uReach, vDistance);
  float ring = exp(-pow((vDistance - uReach + 4.0) / 7.0, 2.0)) * uFront;
  float depthFade = 1.0 - smoothstep(70.0, 160.0, vDistance);
  float lightness = 0.3 + clamp(vWave * 0.16, -0.12, 0.2);
  float alpha = (0.08 + max(vWave, 0.0) * 0.12) * depthFade * woken + ring * 0.5 * depthFade;
  gl_FragColor = vec4(vec3(lightness), alpha);
}
`

export function GridWave() {
  const segments = useAppStore((s) => s.quality.tier) === 'low' ? 56 : 112
  const grid = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(320, 320, segments, segments)
    geometry.rotateX(-Math.PI / 2)
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 }, uRise: { value: 1 }, uReach: { value: 1e5 }, uFront: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    return mesh
  }, [segments])

  useFrame(() => {
    const u = (grid.material as THREE.ShaderMaterial).uniforms
    u.uTime.value = motionClock.t
    if (intro.mode === 'plain' || intro.t > BEATS.end) {
      if (u.uReach.value !== 1e5) {
        u.uReach.value = 1e5
        u.uRise.value = 1
        u.uFront.value = 0
      }
      return
    }
    const p = ramp(intro.t, BEATS.gridStart, BEATS.gridEnd + 0.4)
    u.uReach.value = p <= 0 ? -1e3 : 10 + easeInOutSine(p) * 230
    u.uFront.value = p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p)
    u.uRise.value = easeInOutSine(ramp(intro.t, 0.8, BEATS.figEnd))
  })

  return <primitive object={grid} position={[0, -17.5, 0]} />
}
