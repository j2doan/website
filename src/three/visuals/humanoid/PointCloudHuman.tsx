import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MotionConfig } from '../../../config/motion'
import { JOINT_NAMES, POSE_LEN, compiledPose, poseForSection } from '../../../config/poses'
import * as THREE from 'three'
import { motionClock } from '../../motionClock'
import { BEATS, intro, ramp } from '../../introClock'
import { useAppStore, type LoadPhase } from '../../../store/useAppStore'
import { floorLayout } from '../../regions/keyframes'
import { buildHumanoidGridGeometry, humanoidRestVerts } from './humanoidMesh'
import { createRig, humanoidLive } from './rig'

const POSED_VERTEX = `
uniform float uProgress;
uniform float uBend;
uniform mat4 uJ[${JOINT_NAMES.length}];
attribute float aReveal;
attribute vec4 aSkI;
attribute vec4 aSkW;
varying float vReveal;

void main() {
  vReveal = uProgress <= 0.001
    ? 0.0
    : smoothstep(aReveal - 0.035, aReveal + 0.035, uProgress);
  vec3 bp = position;
  float bs = sign(bp.x);
  float bw = smoothstep(0.75, 1.15, abs(bp.x)) * smoothstep(0.2, 0.9, bp.y);
  vec2 bsh = vec2(bs * 0.9, 3.0);
  vec2 bd = bp.xy - bsh;
  float ban = bs * uBend * bw;
  bp.xy = bsh + vec2(bd.x * cos(ban) - bd.y * sin(ban), bd.x * sin(ban) + bd.y * cos(ban));
  vec4 sp = vec4(0.0);
  for (int k = 0; k < 4; k++) sp += aSkW[k] * (uJ[int(aSkI[k] + 0.5)] * vec4(bp, 1.0));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(sp.xyz, 1.0);
}
`

const GRID_FRAGMENT = `
varying float vReveal;

void main() {
  float alpha = vReveal * 0.82;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vec3(0.68, 0.72, 0.76) * alpha, alpha);
}
`

const MIRROR_VERTEX = POSED_VERTEX.replace('varying float vReveal;', 'varying float vReveal; varying float vH;').replace(
  'gl_Position =',
  'vH = sp.y + 2.91; gl_Position =',
)
const MIRROR_FRAGMENT = `
varying float vReveal;
varying float vH;
uniform float uMirror;

void main() {
  float alpha = vReveal * uMirror * (1.0 - smoothstep(0.0, 3.4, vH));
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(vec3(0.68, 0.72, 0.76) * alpha, alpha);
}
`
const FEET_WORLD_Y = -0.1 - 2.91

const REVEAL_RATE = -Math.log(1 - 0.035) * 60

export function PointCloudHuman() {
  const loadPhase = useAppStore((s) => s.loadPhase)

  const { grid, rig, mirror } = useMemo(() => {
    const rig = createRig(humanoidRestVerts())
    const geometry = buildHumanoidGridGeometry(rig)
    const material = new THREE.ShaderMaterial({
      uniforms: { uProgress: { value: 0 }, uBend: { value: 0 }, uJ: { value: rig.uJ } },
      vertexShader: POSED_VERTEX,
      fragmentShader: GRID_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const grid = new THREE.LineSegments(geometry, material)
    grid.frustumCulled = false
    const mm = new THREE.ShaderMaterial({
      uniforms: { ...(material.uniforms as Record<string, THREE.IUniform>), uMirror: { value: 0.12 } },
      vertexShader: MIRROR_VERTEX,
      fragmentShader: MIRROR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const mirror = new THREE.LineSegments(geometry, mm)
    mirror.frustumCulled = false
    mirror.visible = false
    humanoidLive.rig = rig; humanoidLive.uniforms = material.uniforms
    return { grid, rig, mirror }
  }, [])

  const progressRef = useRef(0)
  const groupRef = useRef<THREE.Group>(null)
  const cur = useRef(new Float32Array(POSE_LEN))
  const scratch = useMemo(() => ({ inv: new THREE.Matrix4(), tgt: new THREE.Vector3() }), [])

  useFrame((state, dt) => {
    const t = motionClock.t
    const titleDriven = intro.mode !== 'plain' && intro.t < BEATS.end + 0.001
    const targetProgress = ({
      void: 0,
      chaos: 0,
      formation: 0.64,
      activation: 1,
      access: 1,
    } as Record<LoadPhase, number>)[loadPhase]
    if (titleDriven) {
      progressRef.current = (1 - Math.exp(-3 * ramp(intro.t, BEATS.figStart, BEATS.figEnd))) / (1 - Math.exp(-3))
    } else {
      progressRef.current += (targetProgress - progressRef.current) * (1 - Math.exp(-Math.min(dt, 0.1) * REVEAL_RATE))
    }

    if (groupRef.current) {
      const breath = 1 + Math.sin(t * 1.6) * 0.006
      groupRef.current.scale.setScalar(breath)
    }

    const material = grid.material as THREE.ShaderMaterial
    material.uniforms.uProgress.value = progressRef.current

    const st = useAppStore.getState()
    mirror.visible = st.view === 'detail' && st.quality.tier !== 'low' && floorLayout()

    if (groupRef.current) {
      const store = useAppStore.getState()
      const neutral = !titleDriven && loadPhase !== 'access'
      const goal = compiledPose(neutral ? 'rest' : poseForSection(store.section))
      const snap = neutral || titleDriven || store.motionPaused
      const c = cur.current
      const kk = snap ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * MotionConfig.scrollSnap)
      for (let i = 0; i < POSE_LEN; i++) c[i] += (goal[i] - c[i]) * kk
      const o = JOINT_NAMES.length * 3
      material.uniforms.uBend.value = c[o]
      groupRef.current.updateWorldMatrix(true, false)
      scratch.tgt.copy(state.camera.position).applyMatrix4(scratch.inv.copy(groupRef.current.matrixWorld).invert())
      rig.update(c, c[o + 1], scratch.tgt, c[o + 2], snap ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 7))
    }
  })

  return (
    <>
      <group ref={groupRef} position={[0, -0.1, 0]}>
        <primitive object={grid} />
      </group>
      <group position={[0, FEET_WORLD_Y, 0]} scale={[1, -1, 1]}>
        <group position={[0, 2.91, 0]}>
          <primitive object={mirror} />
        </group>
      </group>
    </>
  )
}
