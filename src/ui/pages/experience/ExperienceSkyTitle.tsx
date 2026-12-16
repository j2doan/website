import { useEffect, useMemo, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { DEFAULT_CAMERAS } from '../../../config/sections'
import { experience } from '../../../content/experience'
import { useAppStore } from '../../../store/useAppStore'
import { useActiveRole } from './activeRole'
import { usePlainLayout } from '../../usePlainLayout'
import { skySpring, stepSky } from './skySpring'

const DIST = 240
const OPACITY = 1
const RING_STEP = (Math.PI * 2) / 3
const FADE_ANGLE = 0.75
const BACK = 120
const HEAD = new THREE.Vector3(0, 3.6, 0)
const MAX_TILT = Math.acos(0.75)
const TMP_N = new THREE.Vector3()
const REST = new THREE.Object3D()
const MASK = { value: new THREE.Vector2(-2, -1) }
const SLANT_ROLL = 0.012
const wrapPi = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2))

function lines(t: string): [string, string] {
  const w = t.split(' ')
  if (w.length < 2 || t.length <= 22) return [t, '']
  let best = 1
  let d = 1e9
  for (let i = 1; i < w.length; i++) {
    const x = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length)
    if (x < d) { d = x; best = i }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}

function makeTitle(text: string) {
  const c = document.createElement('canvas')
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 8
  const state = { aspect: 4, width: 1, pad: 0 }
  const draw = () => {
    const px = 300
    const ctx = c.getContext('2d')!
    const [a, b] = lines(text)
    const font = `italic 900 ${px}px Montserrat, 'Arial Black', sans-serif`
    ctx.font = font
    c.width = Math.ceil(Math.max(ctx.measureText(a).width, ctx.measureText(b).width) + px * 0.4)
    c.height = Math.ceil(px * (b ? 2.5 : 1.3))
    ctx.font = font
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffffff'
    if (b) {
      ctx.fillText(a, px * 0.2, px * 0.65)
      ctx.fillStyle = '#9a9a9a'
      ctx.fillText(b, px * 0.2, px * 1.8)
    } else ctx.fillText(a, px * 0.2, c.height / 2)
    state.aspect = c.width / c.height
    state.width = c.width
    state.pad = px * 0.2
    tex.dispose()
    tex.needsUpdate = true
  }
  void document.fonts.load('italic 900 48px Montserrat').then(draw, draw)
  draw()
  return { tex, state }
}

const BODY_PX = 64
function makeBody(about: string, wrap: number) {
  const c = document.createElement('canvas')
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 8
  const state = { aspect: 4, h: 1 }
  const draw = () => {
    const ctx = c.getContext('2d')!
    const body = `500 ${BODY_PX}px Montserrat, 'Segoe UI', Arial, sans-serif`
    ctx.font = body
    const lh = BODY_PX * 1.4
    const rows: string[] = []
    let cur = ''
    for (const w of about.split(' ')) {
      const t = cur ? `${cur} ${w}` : w
      if (cur && ctx.measureText(t).width > wrap) { rows.push(cur); cur = w } else cur = t
    }
    rows.push(cur)
    c.width = wrap
    c.height = Math.ceil(rows.length * lh)
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffffff'
    ctx.font = body
    rows.forEach((r, k) => ctx.fillText(r, 0, lh * (k + 0.5)))
    state.aspect = c.width / c.height
    state.h = c.height
    tex.dispose()
    tex.needsUpdate = true
  }
  void document.fonts.load('500 48px Montserrat').then(draw, draw)
  draw()
  return { tex, state }
}

export function ExperienceSkyTitle() {
  const section = useAppStore((s) => s.section)
  const view = useAppStore((s) => s.view)
  const paused = useAppStore((s) => s.motionPaused)
  const activeId = useActiveRole((s) => s.id)
  const idx = Math.max(0, experience.findIndex((e) => e.id === activeId))
  const size = useThree((s) => s.size)
  const [fade, setFade] = useState(0)
  const plain = usePlainLayout()
  const on = section === 'experience' && view !== 'detail' && !plain

  const phone = size.width <= 720
  const titles = useMemo(() => experience.map((e) => makeTitle(e.role)), [])
  const bodies = useMemo(() => experience.map((e) => makeBody(e.about, phone ? 1200 : 2880)), [phone])
  useEffect(() => () => titles.forEach((t) => t.tex.dispose()), [titles])
  useEffect(() => () => bodies.forEach((t) => t.tex.dispose()), [bodies])
  const mk = (tex: THREE.Texture, k: number) => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false, color: new THREE.Color(k, k, k) })
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uMask = MASK
      sh.fragmentShader = 'uniform vec2 uMask;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a *= smoothstep(uMask.x, uMask.y, gl_FragCoord.x);')
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat)
    m.renderOrder = -4
    return m
  }
  const groups = useMemo(
    () =>
      titles.map(({ tex }, i) => {
        const g = new THREE.Group()
        const t = mk(tex, 0.55)
        const b = mk(bodies[i].tex, 0.8)
        g.add(t, b)
        return { g, t, b }
      }),
    [titles, bodies],
  )
  useEffect(
    () => () => {
      groups.forEach(({ t, b }) => [t, b].forEach((m) => { m.geometry.dispose(); (m.material as THREE.Material).dispose() }))
    },
    [groups],
  )

  const cam = useMemo(() => {
    const pose = DEFAULT_CAMERAS.experience
    const c = new THREE.PerspectiveCamera(pose.fov, size.width / size.height, 0.1, 300)
    c.position.set(...pose.position)
    c.lookAt(...pose.target)
    c.updateMatrixWorld()
    const visH = 2 * DIST * Math.tan((pose.fov * Math.PI) / 360)
    return { c, fwd: c.getWorldDirection(new THREE.Vector3()), visH, visW: visH * c.aspect, center: c.position.clone().addScaledVector(c.getWorldDirection(new THREE.Vector3()), DIST) }
  }, [size.width, size.height])

  useFrame((state, dt) => {
    const hold = import.meta.env.DEV ? (window as unknown as { __expS?: number }).__expS : undefined
    stepSky(Math.min(dt, 0.1), idx, experience.length, paused || !on || typeof hold === 'number')
    if (typeof hold === 'number') skySpring.s = hold
    const sS = skySpring.s
    const dpr = state.gl.getPixelRatio()
    MASK.value.set(phone ? -2 : size.width * 0.075 * dpr, phone ? -1 : size.width * 0.11 * dpr)
    const target = on ? 1 : 0
    const nf = paused ? target : fade + (target - fade) * (1 - Math.exp(-dt * 3))
    const f = Math.abs(nf - target) < 0.01 ? target : nf
    if (f !== fade) setFade(f)

    const { c, visH, visW, fwd } = cam
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion)
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion)
    const pxW = (0.25 * visH) / size.height
    let sumY = 0
    let sumW = 0
    groups.forEach(({ g, t, b }, i) => {
      const asp = titles[i].state.aspect
      const w = Math.min(visW * (phone ? 0.84 : 0.7), visH * 0.16 * asp)
      const hh = w / asp
      const left = -visW / 2 + visW * (phone ? 0.08 : 0.18)
      const cx = left + w / 2
      const cy = visH / 2 - visH * (phone ? 0.2 : 0.15) - visH * 0.09
      const R = visH * 1.1
      const dphi = wrapPi((i - sS) * RING_STEP)
      const a = Math.PI / 2 - dphi
      const px = cx
      const py = cy - R
      const u = px + R * Math.cos(a)
      const v = py + R * Math.sin(a)
      const near = Math.max(0, 1 - Math.abs(dphi) / FADE_ANGLE)
      const op = OPACITY * 0.92 * f * near * near * (3 - 2 * near)
      ;(t.material as THREE.MeshBasicMaterial).opacity = op
      ;(b.material as THREE.MeshBasicMaterial).opacity = op
      g.visible = op > 0.003
      g.position.copy(cam.center).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(fwd, BACK * (1 - Math.cos(dphi)))
      REST.position.copy(cam.center).addScaledVector(right, px).addScaledVector(up, cy)
      REST.lookAt(HEAD)
      const tilt = REST.quaternion.angleTo(c.quaternion)
      g.quaternion.copy(c.quaternion)
      if (tilt > 1e-4) g.quaternion.slerp(REST.quaternion, Math.min(1, MAX_TILT / tilt))
      if (near > 0) {
        TMP_N.set(0, 0, 1).applyQuaternion(g.quaternion)
        sumY += near * near * Math.atan2(TMP_N.dot(right), -TMP_N.dot(fwd))
        sumW += near * near
      }
      g.rotateZ(SLANT_ROLL - dphi * 0.85)
      t.scale.set(w, hh, 1)
      const st = bodies[i].state
      const bw = (phone ? 1200 : 2880) * pxW
      const bh = bw / st.aspect
      b.scale.set(bw, bh, 1)
      b.position.set(-w / 2 + (titles[i].state.pad / titles[i].state.width) * w + bw / 2, -hh / 2 - bh / 2 + hh * 0.04, 0)
    })
    if (sumW > 0) skySpring.yaw = sumY / sumW
    if (import.meta.env.DEV) (window as unknown as { __skyGroups?: unknown }).__skyGroups = { groups, titles }
  })
  return (
    <>
      {groups.map(({ g }, i) => (
        <primitive key={i} object={g} />
      ))}
    </>
  )
}
