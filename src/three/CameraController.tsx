import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollJump, scrollState } from '../scroll/scroll'
import { SECTION_ORDER, useAppStore } from '../store/useAppStore'
import { arcBetween, floorLayout, sampleSectionPose } from './regions/keyframes'
import { DETAIL_FOV, detailPoseInto } from './TransitionManager'
import { projects } from '../content/projects'
import { MotionConfig } from '../config/motion'
import { advanceMotionClock, motionClock } from './motionClock'
import { advanceIntro, easeInOutCubic, intro } from './introClock'
import { introCam, introPoseInto } from './introCamera'
import { usePointerParallax } from '../hooks/usePointerParallax'

const LAST = SECTION_ORDER.length - 1
const JUMP_MIN = 0.9
const JUMP_MAX = 1.4
const pwOf = (idx: number) => Math.max(0, 1 - Math.abs(idx - 2))
const OVERVIEW_FRAME_OFFSET = 2.0
const DETAIL_VIEW_SHIFT = 300
const R2_POS: [number, number, number] = [3.6, 1.0, 9.0]
const R2_TGT: [number, number, number] = [1.0, 1.5, 0]
const R2_FOV = 40
const R2_ROLL = 0.03
const PARALLAX_X = 0.22
const PARALLAX_Y = 0.12
const PUSH_SNAP_START = 6.5
const PUSH_SNAP_DETAIL = 5

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const view = useAppStore((s) => s.view)
  const activeProjectId = useAppStore((s) => s.activeProjectId)
  const loadPhase = useAppStore((s) => s.loadPhase)
  const reduceMotion = useAppStore((s) => s.quality.reducedMotion)
  const setSection = useAppStore((s) => s.setSection)

  const look = useRef(new THREE.Vector3(0, 1.0, 0))
  const sectionPosition = useRef(new THREE.Vector3())
  const sectionTarget = useRef(new THREE.Vector3())
  const viewDirection = useRef(new THREE.Vector3())
  const viewRight = useRef(new THREE.Vector3())
  const viewUp = useRef(new THREE.Vector3())
  const framedPosition = useRef(new THREE.Vector3())
  const framedTarget = useRef(new THREE.Vector3())
  const fovRef = useRef(45)
  const snapRef = useRef<number>(MotionConfig.cameraLoadSnap)
  const detailIndex = useMemo(
    () => (activeProjectId ? Math.max(0, (projects.find((p) => p.id === activeProjectId)?.position ?? 1) - 1) : -1),
    [activeProjectId],
  )
  const detailPosition = useRef(new THREE.Vector3())
  const detailTarget = useRef(new THREE.Vector3())
  const lastKey = useRef('')
  const introPos = useRef(new THREE.Vector3())
  const introTgt = useRef(new THREE.Vector3())
  const wasDirect = useRef(false)
  const skipBoost = useRef(0)
  const driftK = useRef(1)
  const rollRef = useRef(0)
  const viewRef = useRef({ x: 0, y: 0 })
  const viewApplied = useRef({ x: 0, y: 0, w: 0, h: 0, on: false })
  const pointerSample = usePointerParallax()
  const driver = useRef({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), fov: 45, roll: 0, vx: 0, vy: 0, ok: false })
  const jumpFrom = useRef({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), fov: 45, roll: 0, vx: 0, vy: 0 })
  const lastTarget = useRef(scrollState.target)

  useFrame((_, dt) => {
    const dtClamped = Math.min(dt, 1 / 30)
    const paused = useAppStore.getState().motionPaused
    advanceMotionClock(dt, paused, view === 'detail')
    advanceIntro(dt, paused)
    if (import.meta.env.DEV) (window as unknown as { __camera: THREE.Camera }).__camera = camera
    const direct = intro.active && !intro.skipped
    if (wasDirect.current && !direct) {
      if (intro.skipped) {
        snapRef.current = 10
        skipBoost.current = 0.7
      } else snapRef.current = MotionConfig.cameraOverviewSnap
    }
    wasDirect.current = direct
    skipBoost.current = Math.max(0, skipBoost.current - dt)

    const key = view === 'detail' ? (activeProjectId ?? '') : ''
    if (key !== lastKey.current) {
      if (!reduceMotion && loadPhase === 'access') snapRef.current = PUSH_SNAP_START
      lastKey.current = key
    }

    const targetSnap =
      loadPhase === 'access'
        ? view === 'detail'
          ? reduceMotion
            ? MotionConfig.cameraDetailSnap
            : PUSH_SNAP_DETAIL
          : MotionConfig.cameraOverviewSnap
        : MotionConfig.cameraLoadSnap
    snapRef.current +=
      (targetSnap - snapRef.current) * (1 - Math.exp(-dtClamped * MotionConfig.cameraSnapRamp))

    const still = (paused || reduceMotion) && !direct && loadPhase === 'access'
    if (scrollState.target !== lastTarget.current) {
      lastTarget.current = scrollState.target
      const dist = Math.abs(scrollState.target - scrollState.current) * LAST
      if (!still && !direct && loadPhase === 'access' && driver.current.ok && (scrollJump.active || dist > 1.05)) {
        const d = driver.current
        jumpFrom.current.pos.copy(d.pos)
        jumpFrom.current.tgt.copy(d.tgt)
        Object.assign(jumpFrom.current, { fov: d.fov, roll: d.roll, vx: d.vx, vy: d.vy })
        scrollJump.from = scrollState.current
        scrollJump.to = scrollState.target
        scrollJump.u = 0
        scrollJump.e = 0
        scrollJump.dur = JUMP_MIN + (JUMP_MAX - JUMP_MIN) * (Math.min(6, Math.max(1, dist)) - 1) / 5
        scrollJump.active = true
      }
    }
    if (scrollJump.active) {
      if (still || direct) {
        scrollJump.active = false
        scrollState.current = scrollState.target
      } else {
        scrollJump.u = Math.min(1, scrollJump.u + dtClamped / scrollJump.dur)
        scrollJump.e = easeInOutCubic(scrollJump.u)
        scrollState.current = scrollJump.from + (scrollJump.to - scrollJump.from) * scrollJump.e
        if (scrollJump.u >= 1) {
          scrollJump.active = false
          scrollState.current = scrollJump.to
        }
      }
    } else {
      scrollState.current = still
        ? scrollState.target
        : scrollState.current + (scrollState.target - scrollState.current) * (1 - Math.exp(-dtClamped * MotionConfig.scrollSnap))
    }

    const sectionIndex = Math.round(scrollState.target * (SECTION_ORDER.length - 1))
    if (view !== 'detail' && sectionIndex !== scrollState.sectionIndex) {
      scrollState.sectionIndex = sectionIndex
      setSection(SECTION_ORDER[sectionIndex])
    }

    let pos: THREE.Vector3
    let tgt: THREE.Vector3
    let fov: number
    let sampledRoll = 0
    let sampledViewX = 0
    let sampledViewY = 0
    if (view === 'detail' && detailIndex >= 0) {
      detailPoseInto(detailIndex, detailPosition.current, detailTarget.current)
      const r2 = floorLayout()
      if (r2) {
        detailPosition.current.set(...R2_POS)
        detailTarget.current.set(...R2_TGT)
      }
      pos = detailPosition.current
      tgt = detailTarget.current
      fov = r2 ? R2_FOV : DETAIL_FOV
      sampledRoll = r2 ? R2_ROLL : 0
      sampledViewX = r2 ? DETAIL_VIEW_SHIFT : 0
    } else {
      const jumping = scrollJump.active
      const pose = sampleSectionPose(
        jumping ? scrollJump.to : scrollState.current,
        sectionPosition.current,
        sectionTarget.current,
      )
      if (jumping) {
        const j = jumpFrom.current
        const e = scrollJump.e
        arcBetween(j.pos, pose.position, e, pose.position)
        pose.target.lerpVectors(j.tgt, pose.target, e)
        pose.fov = j.fov + (pose.fov - j.fov) * e
        pose.roll = j.roll + (pose.roll - j.roll) * e
        pose.viewX = j.vx + (pose.viewX - j.vx) * e
        pose.viewY = j.vy + (pose.viewY - j.vy) * e
      }
      {
        const d = driver.current
        d.pos.copy(pose.position)
        d.tgt.copy(pose.target)
        d.fov = pose.fov
        d.roll = pose.roll
        d.vx = pose.viewX
        d.vy = pose.viewY
        d.ok = true
      }
      pos = pose.position
      tgt = pose.target
      fov = pose.fov
      sampledRoll = pose.roll
      sampledViewX = pose.viewX
      sampledViewY = pose.viewY
      const pw = scrollJump.active
        ? pwOf(scrollJump.from * LAST) + (pwOf(scrollJump.to * LAST) - pwOf(scrollJump.from * LAST)) * scrollJump.e
        : Math.max(0, 1 - Math.abs(scrollState.current * (SECTION_ORDER.length - 1) - 2))
      const fw = 1 + (Math.min(1, 1.6 / (size.width / size.height)) - 1) * pw
      if (fw < 1) {
        fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * fw) * 180) / Math.PI
        sampledViewY -= 0.389 * (1 / fw - 1) * size.height * (1440 / size.width)
      }
      driftK.current += ((paused || reduceMotion ? 0 : 1) - driftK.current) * (1 - Math.exp(-dtClamped * 4))
      if (driftK.current > 0.001) {
        const t = motionClock.t
        pos.x += Math.sin(t * 0.2) * 0.25 * driftK.current
        pos.y += Math.cos(t * 0.16) * 0.1 * driftK.current
      }
    }

    if (view !== 'detail') {
      viewDirection.current.copy(tgt).sub(pos).normalize()
      viewRight.current.crossVectors(viewDirection.current, camera.up).normalize()
      framedPosition.current.copy(pos).addScaledVector(viewRight.current, -OVERVIEW_FRAME_OFFSET)
      framedTarget.current.copy(tgt).addScaledVector(viewRight.current, -OVERVIEW_FRAME_OFFSET)
      pos = framedPosition.current
      tgt = framedTarget.current
      if (!direct) {
        const m = pointerSample(dt, !paused, reduceMotion)
        if (m.x !== 0 || m.y !== 0) {
          viewUp.current.crossVectors(viewRight.current, viewDirection.current)
          pos.addScaledVector(viewRight.current, m.x * PARALLAX_X).addScaledVector(viewUp.current, m.y * PARALLAX_Y)
        }
      }
    }

    let poseRoll = 0
    if (!reduceMotion) poseRoll = sampledRoll
    rollRef.current += (poseRoll - rollRef.current) * (1 - Math.exp(-dtClamped * MotionConfig.fovSnap))
    let roll = rollRef.current
    if (direct) {
      introPoseInto(intro.t, introPos.current, introTgt.current, pos, tgt, fov, rollRef.current)
      camera.position.copy(introPos.current)
      look.current.copy(introTgt.current)
      fovRef.current = introCam.fov
      roll = introCam.roll
      camera.fov = fovRef.current
      camera.updateProjectionMatrix()
    } else {
      const k = still ? 1 : 1 - Math.exp(-dtClamped * snapRef.current)

      camera.position.lerp(pos, k)
      look.current.lerp(tgt, k)

      const fovK = still ? 1 : 1 - Math.exp(-dtClamped * (skipBoost.current > 0 ? 9 : MotionConfig.fovSnap))
      fovRef.current += (fov - fovRef.current) * fovK
      if (Math.abs(camera.fov - fovRef.current) > 0.01) {
        camera.fov = fovRef.current
        camera.updateProjectionMatrix()
      }
    }

    const vk = direct || still ? 1 : 1 - Math.exp(-dtClamped * snapRef.current)
    const vs = size.width / 1440
    viewRef.current.x += (sampledViewX * vs - viewRef.current.x) * vk
    viewRef.current.y += (sampledViewY * (size.height / 900) - viewRef.current.y) * vk
    const va = viewApplied.current
    const vx = Math.abs(viewRef.current.x) < 0.05 ? 0 : viewRef.current.x
    const vy = Math.abs(viewRef.current.y) < 0.05 ? 0 : viewRef.current.y
    if (vx !== 0 || vy !== 0) {
      if (!va.on || va.x !== vx || va.y !== vy || va.w !== size.width || va.h !== size.height) {
        camera.setViewOffset(size.width, size.height, vx, vy, size.width, size.height)
        va.x = vx
        va.y = vy
        va.w = size.width
        va.h = size.height
        va.on = true
      }
    } else if (va.on) {
      camera.clearViewOffset()
      va.on = false
    }

    camera.lookAt(look.current)
    if (roll !== 0) camera.rotateZ(roll)
  }, -1)

  return null
}
