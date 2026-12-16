import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import { BEATS, easeInOutSine, intro, ramp, smooth } from '../introClock'

const FLOOR_Y = -17.25
const CEILING_Y = 58
const HALF_WIDTH = 144
const HALF_DEPTH = 144
const CENTRAL_CLEAR_RADIUS = 60
const CENTRAL_CLEAR_AXIS = 36
const MAX_REACH = 300

const VERTEX = `
varying float vD;
void main() {
  vD = length(position.xz) + (position.y + 17.25) * 0.6;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uReach;
uniform float uFront;
varying float vD;
void main() {
  float edge = uReach - vD;
  float drawn = smoothstep(0.0, 14.0, edge);
  float front = exp(-pow((edge - 6.0) / 9.0, 2.0)) * uFront;
  float a = uOpacity * (drawn + front * 7.0);
  if (a < 0.001) discard;
  gl_FragColor = vec4(uColor, a);
}
`

function addSegment(vertices: number[], a: [number, number, number], b: [number, number, number]) {
  vertices.push(...a, ...b)
}

export function GridMatrix() {
  const tier = useAppStore((s) => s.quality.tier)
  const xDivisions = tier === 'high' ? 9 : tier === 'medium' ? 7 : 5
  const zDivisions = tier === 'high' ? 9 : tier === 'medium' ? 7 : 5
  const heightLevels = tier === 'high' ? 4 : tier === 'medium' ? 4 : 3

  const grid = useMemo(() => {
    const vertices: number[] = []
    const xStep = (HALF_WIDTH * 2) / (xDivisions - 1)
    const zStep = (HALF_DEPTH * 2) / (zDivisions - 1)
    const heightStep = (CEILING_Y - FLOOR_Y) / (heightLevels - 1)
    const xStart = -HALF_WIDTH + xStep * 0.5
    const xEnd = xStart + xStep * (xDivisions - 1)
    const zStart = -HALF_DEPTH + zStep * 0.5
    const zEnd = zStart + zStep * (zDivisions - 1)

    for (let xi = 0; xi < xDivisions; xi++) {
      const x = xStart + xi * xStep
      for (let zi = 0; zi < zDivisions; zi++) {
        const z = zStart + zi * zStep
        if (Math.hypot(x, z) < CENTRAL_CLEAR_RADIUS) continue
        addSegment(vertices, [x, FLOOR_Y, z], [x, CEILING_Y, z])
      }
    }

    for (let yi = 1; yi < heightLevels; yi++) {
      const y = FLOOR_Y + yi * heightStep
      for (let zi = 0; zi < zDivisions; zi++) {
        const z = zStart + zi * zStep
        if (Math.abs(z) < CENTRAL_CLEAR_AXIS) continue
        addSegment(vertices, [xStart, y, z], [xEnd, y, z])
      }
      for (let xi = 0; xi < xDivisions; xi++) {
        const x = xStart + xi * xStep
        if (Math.abs(x) < CENTRAL_CLEAR_AXIS) continue
        addSegment(vertices, [x, y, zStart], [x, y, zEnd])
      }
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#687078') },
        uOpacity: { value: 0.055 },
        uReach: { value: 1e5 },
        uFront: { value: 0 },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const lines = new THREE.LineSegments(geometry, material)
    lines.rotation.y = Math.PI / 4
    lines.frustumCulled = false
    return lines
  }, [xDivisions, zDivisions, heightLevels])

  useFrame(() => {
    const u = (grid.material as THREE.ShaderMaterial).uniforms
    if (intro.mode === 'plain' || intro.t > BEATS.end) {
      if (u.uReach.value !== 1e5) {
        u.uReach.value = 1e5
        u.uFront.value = 0
        u.uOpacity.value = 0.055
      }
      return
    }
    const p = ramp(intro.t, BEATS.gridStart, BEATS.gridEnd)
    u.uOpacity.value = 0.055 * (1 + 7 * (1 - smooth(ramp(intro.t, BEATS.gridEnd, BEATS.end))))
    u.uReach.value = p <= 0 ? -1e3 : 20 + easeInOutSine(p) * (MAX_REACH - 20)
    u.uFront.value = p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p)
  })

  return <primitive object={grid} />
}
