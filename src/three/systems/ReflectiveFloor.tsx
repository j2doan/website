import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import { floorLayout } from '../regions/keyframes'

const VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`
const FRAG = `
varying vec2 vUv;
uniform float uOn;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float d = length(p * vec2(1.0, 1.0));
  float body = smoothstep(1.0, 0.15, d) * 0.16;
  float rim = smoothstep(0.55, 0.78, d) * smoothstep(1.0, 0.78, d) * 0.07;
  float a = (body + rim) * uOn;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vec3(0.8) * a, a);
}
`
export const FLOOR_Y = -3.01

export function ReflectiveFloor() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uOn: { value: 0 } },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )
  const mesh = useMemo(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), mat)
    m.rotation.x = -Math.PI / 2
    m.position.set(0.5, FLOOR_Y + 0.01, 1)
    m.renderOrder = -1
    m.visible = false
    return m
  }, [mat])

  useFrame((_, dt) => {
    const st = useAppStore.getState()
    const want = st.view === 'detail' && st.quality.tier !== 'low' && floorLayout() ? 1 : 0
    const u = mat.uniforms.uOn
    u.value = st.motionPaused ? want : u.value + (want - u.value) * (1 - Math.exp(-Math.min(dt, 0.1) * 6))
    mesh.visible = u.value > 0.003
  })
  return <primitive object={mesh} />
}
