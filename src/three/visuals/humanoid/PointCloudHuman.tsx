import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore, type LoadPhase } from '../../../store/useAppStore'
import { buildHumanoidGridGeometry } from './humanoidMesh'

const GRID_VERTEX = /* glsl */ `
uniform float uProgress;
attribute float aReveal;
varying float vReveal;

void main() {
  vReveal = uProgress <= 0.001
    ? 0.0
    : smoothstep(aReveal - 0.035, aReveal + 0.035, uProgress);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const GRID_FRAGMENT = /* glsl */ `
varying float vReveal;

void main() {
  float alpha = vReveal * 0.82;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vec3(0.68, 0.72, 0.76) * alpha, alpha);
}
`

export function PointCloudHuman() {
  const loadPhase = useAppStore((s) => s.loadPhase)

  const grid = useMemo(() => {
    const geometry = buildHumanoidGridGeometry()
    const material = new THREE.ShaderMaterial({
      uniforms: { uProgress: { value: 0 } },
      vertexShader: GRID_VERTEX,
      fragmentShader: GRID_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return new THREE.LineSegments(geometry, material)
  }, [])

  const progressRef = useRef(0)
  const groupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const targetProgress = ({
      void: 0,
      chaos: 0,
      formation: 0.64,
      activation: 1,
      access: 1,
    } as Record<LoadPhase, number>)[loadPhase]
    progressRef.current += (targetProgress - progressRef.current) * 0.035

    if (groupRef.current) {
      const breath = 1 + Math.sin(t * 1.6) * 0.006
      groupRef.current.scale.setScalar(breath)
    }

    const material = grid.material as THREE.ShaderMaterial
    material.uniforms.uProgress.value = progressRef.current
  })

  return (
    <group ref={groupRef} position={[0, -0.1, 0]}>
      <primitive object={grid} />
    </group>
  )
}
