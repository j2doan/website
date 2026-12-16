import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import { motionClock } from '../../../three/motionClock'
import { DEFAULT_CAMERAS } from '../../../config/sections'
import { skySpring } from './skySpring'

const K = 10
const COUNT = { high: 1400, medium: 700, low: 320 }
const POLE = [0.5, -0.16]
const SKY_PER_STEP = (30 * Math.PI) / 180
const REV_S = 270

const VERT = `
uniform float uRot, uAsp, uSpin, uFade, uYaw, uWD; uniform vec2 uPole, uShift;
attribute vec2 aB;
varying float vA;
void main(){
  float r = position.x, th = position.y, k = position.z;
  float len = aB.y * (1.0 + 0.9 * uSpin);
  float a = th + uRot - k * len;
  vec2 p = vec2(uPole.x * uAsp, uPole.y) + r * vec2(cos(a), sin(a));
  vec2 n0 = vec2(p.x / uAsp * 2.0 - 1.0, p.y * 2.0 - 1.0);
  n0 = vec2(n0.x * cos(uYaw), n0.y) / (1.0 + n0.x * uWD * sin(uYaw));
  vec2 ndc = n0 + uShift;
  vec2 uv = ndc * 0.5 + 0.5;
  float hy = 0.47 + 0.085 * smoothstep(0.0, 0.56, uv.x) - 0.02 * smoothstep(0.56, 1.0, uv.x) + uShift.y * 0.5;
  float d = uv.y - hy;
  float up = smoothstep(0.0, 0.2, d);
  float m = up * (0.35 + 0.65 * smoothstep(0.0, 0.5, d));
  m *= 1.0 - 0.75 * smoothstep(0.62, 0.36, uv.x) * smoothstep(0.52, 0.7, uv.y);
  float f = 1.0 - k;
  vA = aB.x * 0.8 * f * f * uFade * m;
  gl_Position = vec4(ndc, 0.9999, 1.0);
}`
const FRAG = `varying float vA; void main(){ gl_FragColor = vec4(vec3(1.0), vA); }`

export function ExperienceStarSky() {
  const tier = useAppStore((s) => s.quality.tier)
  return <Sky n={COUNT[tier]} />
}

function Sky({ n }: { n: number }) {
  const size = useThree((s) => s.size)
  const obj = useMemo(() => {
    const pos = new Float32Array(n * K * 2 * 3)
    const bl = new Float32Array(n * K * 2 * 2)
    const R0 = 0.6
    const R1 = 1.6
    let o = 0
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(R0 * R0 + Math.random() * (R1 * R1 - R0 * R0))
      const th = Math.random() * Math.PI * 2
      const px = 0.04 + Math.pow(Math.random(), 1.6) * 0.3
      const len = px / r
      const br = 0.1 + Math.pow(Math.random(), 3) * 0.5
      for (let j = 0; j < K; j++) {
        for (let e = 0; e < 2; e++) {
          pos[o * 3] = r; pos[o * 3 + 1] = th; pos[o * 3 + 2] = (j + e) / K
          bl[o * 2] = br; bl[o * 2 + 1] = len
          o++
        }
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aB', new THREE.BufferAttribute(bl, 2))
    const mat = new THREE.ShaderMaterial({
      uniforms: { uRot: { value: 0 }, uAsp: { value: 1.6 }, uSpin: { value: 0 }, uYaw: { value: 0 }, uWD: { value: 0.6 }, uFade: { value: 0 }, uPole: { value: new THREE.Vector2(POLE[0], POLE[1]) }, uShift: { value: new THREE.Vector2() } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false,
    })
    const m = new THREE.LineSegments(geo, mat)
    m.frustumCulled = false
    m.renderOrder = -6
    m.visible = false
    m.raycast = () => {}
    return m
  }, [n])
  useEffect(() => () => { obj.geometry.dispose(); (obj.material as THREE.Material).dispose() }, [obj])
  const fade = useMemo(() => ({ v: 0 }), [])
  const far = useMemo(() => {
    const pose = DEFAULT_CAMERAS.experience
    const c = new THREE.Vector3(...pose.position)
    return { p: new THREE.Vector3(...pose.target).sub(c).normalize().multiplyScalar(1000).add(c), tmp: new THREE.Vector3() }
  }, [])

  useFrame((state, dtRaw) => {
    const st = useAppStore.getState()
    const off = import.meta.env.DEV && (window as unknown as { __noStars?: boolean }).__noStars
    const target = st.section === 'experience' && st.view !== 'detail' && !off ? 1 : 0
    const still = st.quality.reducedMotion || st.motionPaused
    fade.v += (target - fade.v) * (still ? 1 : 1 - Math.exp(-Math.min(dtRaw, 0.1) * 3))
    if (Math.abs(fade.v - target) < 0.01) fade.v = target
    obj.visible = fade.v > 0.005
    if (!obj.visible) return
    const u = (obj.material as THREE.ShaderMaterial).uniforms
    const t = still ? 0 : motionClock.t
    u.uRot.value = (t * Math.PI * 2) / REV_S + skySpring.s * SKY_PER_STEP
    u.uSpin.value = still ? 0 : Math.min(Math.abs(skySpring.v), 3)
    u.uAsp.value = size.width / size.height
    u.uYaw.value = skySpring.yaw
    u.uWD.value = Math.tan((DEFAULT_CAMERAS.experience.fov * Math.PI) / 360) * u.uAsp.value
    u.uFade.value = fade.v
    far.tmp.copy(far.p).project(state.camera)
    u.uShift.value.set(far.tmp.x, far.tmp.y)
  })
  return <primitive object={obj} />
}
