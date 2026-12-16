import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import { N, SKILL_CARDS, SLOTS, TIERS, ring, settleShown, slotOf } from '../skillsRingState'
import { humanoidRestVerts } from '../visuals/humanoid/humanoidMesh'
import { humanoidLive } from '../visuals/humanoid/rig'
import { PLAIN_MQ, isPlain } from '../../ui/usePlainLayout'
import { WIN_DESK, WIN_PHONE, layoutWindow, paintWindow, type WinLayout } from './skillsWindow'

const CW = 5.6
const CH = 3.6
const BEND = (18 * Math.PI) / 180
const R = 14
const TIER_PITCH = 4.3
const BIG = 1.12
const DRIFT = 0.2
const STEP = (2 * Math.PI) / SLOTS
const TW = 512
const TH = 320
const WIDE = { pos: [11.5, 1.2, 2] as const, scale: 1 }
const PHONE = { pos: [0, -1.9, 6.2] as const, scale: 0.34 }
const phoneMQs = typeof matchMedia === 'function' ? [matchMedia(PLAIN_MQ), matchMedia('(pointer: coarse)')] : []
const isPhone = () => phoneMQs.some((m) => m.matches)

const ALL_SECS = 1.5
const eul = new THREE.Euler()
const qRing = new THREE.Quaternion()
const qCam = new THREE.Quaternion()
const qRootInv = new THREE.Quaternion()
const vA = new THREE.Vector3()
const vB = new THREE.Vector3()
const vX = new THREE.Vector3()
const vY = new THREE.Vector3()
const vDir = new THREE.Vector3()
const vFwd = new THREE.Vector3()
function screenToLocal(camera: THREE.Camera, size: { width: number; height: number }, px: number, py: number, d: number, rp: THREE.Vector3, rs: number, out: THREE.Vector3) {
  vDir.set((px / size.width) * 2 - 1, -((py / size.height) * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize()
  camera.getWorldDirection(vFwd)
  out.copy(camera.position).addScaledVector(vDir, d / Math.max(0.1, vDir.dot(vFwd)))
  out.sub(rp).divideScalar(rs)
}

const figRest = { v: null as Float32Array | null }
const vP = new THREE.Vector3()
const vQ = new THREE.Vector3()
const vR = new THREE.Vector3()
// Same arm-bend and 4-influence skinning as the figure vertex shader; keep in sync.
function figureExtent(camera: THREE.Camera, size: { width: number; height: number }, out: { minX: number; maxX: number; minY: number; maxY: number }) {
  const v = (figRest.v ??= humanoidRestVerts().slice())
  const rig = humanoidLive.rig
  const bend = (humanoidLive.uniforms?.uBend?.value as number | undefined) ?? 0
  camera.updateMatrixWorld()
  out.minX = out.minY = 1e9
  out.maxX = out.maxY = -1e9
  const n = v.length / 3
  for (let i = 0; i < n; i++) {
    vP.set(v[i * 3], v[i * 3 + 1], v[i * 3 + 2])
    if (rig) {
      const bs = Math.sign(vP.x)
      const bw = sst(0.75, 1.15, Math.abs(vP.x)) * sst(0.2, 0.9, vP.y)
      const a = bs * bend * bw
      const dx = vP.x - bs * 0.9
      const dy = vP.y - 3.0
      vP.x = bs * 0.9 + dx * Math.cos(a) - dy * Math.sin(a)
      vP.y = 3.0 + dx * Math.sin(a) + dy * Math.cos(a)
      vQ.set(0, 0, 0)
      for (let k = 0; k < 4; k++) vQ.addScaledVector(vR.copy(vP).applyMatrix4(rig.uJ[rig.skinI[i * 4 + k]]), rig.skinW[i * 4 + k])
      vP.copy(vQ)
    }
    vP.y -= 0.1
    vP.project(camera)
    if (vP.z > 1) continue
    const sx = (vP.x * 0.5 + 0.5) * size.width
    const sy = (-vP.y * 0.5 + 0.5) * size.height
    if (sx < out.minX) out.minX = sx
    if (sx > out.maxX) out.maxX = sx
    if (sy < out.minY) out.minY = sy
    if (sy > out.maxY) out.maxY = sy
  }
}
const FIG = { minX: 0, maxX: 0, minY: 0, maxY: 0 }
const vCam = new THREE.Vector3()

const sst = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function wrapText(x: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const rows: string[] = []
  let cur = ''
  for (const w of text.split(' ')) {
    const s = cur ? `${cur} ${w}` : w
    if (x.measureText(s).width > maxW && cur) {
      rows.push(cur)
      cur = w
    } else cur = s
  }
  rows.push(cur)
  return rows
}

function paint(cv: HTMLCanvasElement, i: number) {
  const x = cv.getContext('2d')!
  const { name, group } = SKILL_CARDS[i]
  const mono = (w: number, px: number) => `${w} ${px}px "IBM Plex Mono", Consolas, monospace`
  x.fillStyle = '#0c0c0c'
  x.fillRect(0, 0, TW, TH)
  x.strokeStyle = '#8a8a8a'
  x.lineWidth = 6
  x.strokeRect(3, 3, TW - 6, TH - 6)
  const bar = 58
  x.fillStyle = '#2b2b2b'
  x.fillRect(3, 3, TW - 6, bar)
  x.fillStyle = '#bdbdbd'
  for (let k = 0; k < 3; k++) {
    x.beginPath()
    x.arc(32 + k * 30, 3 + bar / 2, 8, 0, Math.PI * 2)
    x.fill()
  }
  x.textBaseline = 'middle'
  x.fillStyle = '#e0e0e0'
  x.font = mono(500, 28)
  x.fillText('PS C:\\skills>', 130, 3 + bar / 2 + 1)
  const pad = 28
  x.textBaseline = 'alphabetic'
  x.fillStyle = '#b0b0b0'
  x.font = mono(500, 28)
  const cat = wrapText(x, `# ${group.toLowerCase()}`, TW - 2 * pad)
  cat.forEach((r, k) => x.fillText(r, pad, bar + 46 + k * 32))
  const top = bar + 46 + (cat.length - 1) * 32 + 18
  const bottom = TH - 22
  let px = 54
  let rows: string[] = []
  const cur = (p: number) => p * 0.5 + 8
  let maxW = 0
  for (; px >= 26; px -= 2) {
    x.font = mono(700, px)
    maxW = TW - 2 * pad - px * 1.2 - cur(px)
    rows = wrapText(x, name, maxW)
    if (rows.every((r) => x.measureText(r).width <= maxW) && rows.length * px * 1.2 <= bottom - top) break
  }
  px = Math.max(px, 26)
  let y = (top + bottom) / 2 - ((rows.length - 1) * px * 1.2) / 2 + px * 0.34
  x.fillStyle = '#fff'
  rows.forEach((r, k) => {
    x.font = mono(700, px)
    if (k === 0) x.fillText('>', pad, y)
    x.fillText(r, pad + px * 1.2, y)
    if (k === rows.length - 1) x.fillRect(pad + px * 1.2 + x.measureText(r).width + 8, y - px * 0.8, px * 0.5, px * 0.9)
    y += px * 1.2
  })
}

export function SkillsRing() {
  const [phone, setPhone] = useState(isPhone)
  useEffect(() => {
    const f = () => setPhone(isPhone())
    phoneMQs.forEach((m) => m.addEventListener('change', f))
    return () => phoneMQs.forEach((m) => m.removeEventListener('change', f))
  }, [])

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(CW, CH, 24, 1)
    const p = g.attributes.position
    const r = CW / BEND
    for (let j = 0; j < p.count; j++) p.setZ(j, r - Math.sqrt(r * r - p.getX(j) ** 2))
    g.computeVertexNormals()
    return g
  }, [])
  const { mats, texs } = useMemo(() => {
    const texs = SKILL_CARDS.map((_, i) => {
      const cv = document.createElement('canvas')
      cv.width = TW
      cv.height = TH
      paint(cv, i)
      const t = new THREE.CanvasTexture(cv)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      return t
    })
    const mats = texs.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, toneMapped: false, fog: false }))
    return { mats, texs }
  }, [])
  useEffect(() => {
    let live = true
    Promise.all([document.fonts.load('italic 900 60px Montserrat'), document.fonts.load('500 38px "IBM Plex Mono"')]).then(() => {
      if (!live) return
      texs.forEach((t, i) => {
        paint(t.image as HTMLCanvasElement, i)
        t.needsUpdate = true
      })
    })
    return () => {
      live = false
    }
  }, [texs])
  useEffect(
    () => () => {
      geo.dispose()
      mats.forEach((m) => m.dispose())
      texs.forEach((t) => t.dispose())
    },
    [geo, mats, texs],
  )

  const win = useMemo(() => {
    const sz = { ...(phone ? WIN_PHONE : WIN_DESK) }
    const canvas = document.createElement('canvas')
    canvas.width = sz.w
    canvas.height = sz.h
    const ctx = canvas.getContext('2d')!
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, fog: false })
    const geo = new THREE.PlaneGeometry(1, 1)
    const mesh = new THREE.Mesh(geo, mat)
    mesh.raycast = () => {}
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.renderOrder = -1
    return { sz, canvas, ctx, tex, mat, geo, mesh, L: null as WinLayout | null, valid: false, cL: new THREE.Vector3(), q: new THREE.Quaternion(), wL: 1, hL: 1, lastChars: -1, lastBlink: false, cx: 0, cy: 0, pw: 1, ph: 1, pos: new THREE.Vector3() }
  }, [phone])
  useEffect(() => () => { win.tex.dispose(); win.mat.dispose(); win.geo.dispose() }, [win])

  const root = useRef<THREE.Group>(null!)
  const meshes = useRef<THREE.Mesh[]>([])
  const st = useRef({ fade: 0 })

  useFrame((state, rawDt) => {
    const camera = state.camera
    const dt = Math.min(rawDt, 0.1)
    const { section, view, quality } = useAppStore.getState()
    const motionPaused = useAppStore.getState().motionPaused || quality.reducedMotion
    const on = section === 'skills' && view === 'overview' && !isPlain()
    const s = st.current
    s.fade = motionPaused ? (on ? 1 : 0) : s.fade + ((on ? 1 : 0) - s.fade) * (1 - Math.exp(-dt * (on ? 4 : 12)))
    root.current.visible = s.fade > 0.01
    if (!root.current.visible) {
      ring.all = false
      ring.p = 0
      win.valid = false
      return
    }
    const goal = ring.all ? 1 : 0
    if (on) ring.p = motionPaused ? goal : ring.p < goal ? Math.min(goal, ring.p + dt / ALL_SECS) : Math.max(goal, ring.p - dt / ALL_SECS)
    const P = ring.p
    if (P > 0.0005 || !on) {
    } else if (motionPaused) {
      ring.off = ring.offT
      ring.vel = 0
    } else if (ring.dragging) {
      ring.gain = 0
    } else {
      if (ring.vel !== 0) {
        ring.off += ring.vel * dt
        ring.offT = ring.off
        ring.vel *= Math.exp(-dt * 3.2)
        if (Math.abs(ring.vel) < 0.02) {
          ring.vel = 0
          settleShown()
        }
      } else {
        ring.off += (ring.offT - ring.off) * (1 - Math.exp(-dt * 4.5))
        ring.gain += (1 - ring.gain) * (1 - Math.exp(-dt * 1.6))
      }
      ring.drift += DRIFT * ring.gain * dt
    }
    const f = ring.drift + ring.off
    const rp = root.current.position
    const rs = root.current.scale.x
    const dFront = Math.hypot(rp.x - camera.position.x, rp.y - camera.position.y, rp.z - rs * R - camera.position.z)
    let flyD = 0
    if (P > 0.0005) {
      camera.getWorldQuaternion(qCam)
      root.current.getWorldQuaternion(qRootInv).invert()
      qCam.premultiply(qRootInv)
      flyD = Math.hypot(camera.position.x, camera.position.y - 1, camera.position.z) + (phone ? -4 : 1.5)
    }
    const perPx = (2 * flyD * Math.tan((((camera as THREE.PerspectiveCamera).fov ?? 45) * Math.PI) / 360)) / state.size.height / rs
    if (P <= 0.0005 && !ring.all) win.valid = false
    if (P > 0.0005 && on) {
      const sw = state.size.width
      const sh = state.size.height
      let xl: number, xr: number, yt: number, yb: number
      if (phone) [xl, xr, yt, yb] = [0.04 * sw, 0.96 * sw, 0.13 * sh, 0.69 * sh]
      else {
        figureExtent(camera, state.size, FIG)
        ;[xl, xr, yt, yb] = [FIG.maxX + Math.max(24, 0.03 * sw), 0.9 * sw, 0.17 * sh, 0.8 * sh]
      }
      const th = yb - yt
      const tw = Math.max(60, Math.min(xr - xl, th * (phone ? WIN_PHONE.w / WIN_PHONE.h : 1.6)))
      if (!win.valid || tw < win.pw - 0.5 || tw > win.pw * 1.06 || Math.abs(th - win.ph) > 3) {
        const K = Math.min(phone ? 2 : 1.85, 2048 / tw)
        win.sz.w = win.canvas.width = Math.round(tw * K)
        win.sz.h = win.canvas.height = Math.round(th * K)
        win.L = layoutWindow(win.ctx, win.sz, Math.ceil(12 * K), phone ? 34 : 56)
        win.pw = tw
        win.ph = th
        win.tex.dispose()
        win.lastChars = -1
        win.valid = true
      }
      win.cx = xl + (xr - xl) / 2
      win.cx = Math.min(xr - win.pw / 2, Math.max(xl + win.pw / 2, win.cx))
      win.cy = (yt + yb) / 2
      if (import.meta.env.DEV) (window as unknown as { __skillsFit: unknown }).__skillsFit = { win: { x0: win.cx - win.pw / 2, x1: win.cx + win.pw / 2, y0: win.cy - win.ph / 2, y1: win.cy + win.ph / 2 }, fig: { ...FIG }, font: win.L?.font, K: win.sz.w / win.pw, size: [sw, sh], phone }
    }
    const WL = win.L
    if (WL && win.valid && P > 0.0005) {
      screenToLocal(camera, state.size, win.cx, win.cy, flyD, rp, rs, win.cL)
      win.wL = win.pw * perPx
      win.hL = win.ph * perPx
      vCam.copy(camera.position).sub(rp).divideScalar(rs)
      win.mesh.position.copy(win.cL).sub(vCam).multiplyScalar(1.02).add(vCam)
      win.q.copy(qCam)
      win.mesh.quaternion.copy(win.q)
      win.mesh.scale.set(win.wL * 1.02, win.hL * 1.02, 1)
      if (import.meta.env.DEV) {
        camera.updateMatrixWorld()
        camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
        win.mesh.updateMatrixWorld(true)
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
        for (const [cx, cy] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
          vCam.set(cx, cy, 0).applyMatrix4(win.mesh.matrixWorld).project(camera)
          x0 = Math.min(x0, (vCam.x * 0.5 + 0.5) * state.size.width); x1 = Math.max(x1, (vCam.x * 0.5 + 0.5) * state.size.width)
          y0 = Math.min(y0, (0.5 - vCam.y * 0.5) * state.size.height); y1 = Math.max(y1, (0.5 - vCam.y * 0.5) * state.size.height)
        }
        ;(window as unknown as { __skillsRect: unknown }).__skillsRect = { x0, x1, y0, y1, op: win.mat.opacity, w: win.sz.w, h: win.sz.h }
      }
      const typed = P >= 1 ? 1 : Math.min(1, Math.max(0, (P - 0.5) / 0.45))
      const chars = Math.floor(WL.total * typed)
      const blink = P >= 1 && !motionPaused ? Math.floor(performance.now() / 530) % 2 === 0 : true
      if (chars !== win.lastChars || blink !== win.lastBlink) {
        win.lastChars = chars
        win.lastBlink = blink
        paintWindow(win.ctx, win.sz, WL, chars, blink)
        win.tex.needsUpdate = true
      }
      win.mat.opacity = sst(0.3, 0.55, P) * s.fade
    } else win.mat.opacity = 0
    win.mesh.visible = win.mat.opacity > 0.01
    vX.set(1, 0, 0).applyQuaternion(win.q)
    vY.set(0, 1, 0).applyQuaternion(win.q)
    for (let i = 0; i < N; i++) {
      const m = meshes.current[i]
      if (!m) continue
      let d = slotOf(i) - (((f % SLOTS) + SLOTS) % SLOTS)
      d = ((((d + SLOTS / 2) % SLOTS) + SLOTS) % SLOTS) - SLOTS / 2
      const th = d * STEP
      const a = sst(0, 1, 1 - Math.abs(d) / 0.9)
      m.position.set(R * Math.sin(th), (1 - (i % TIERS)) * TIER_PITCH, -R * Math.cos(th))
      m.rotation.set(0, -th, 0)
      const dist = Math.hypot(rp.x + rs * m.position.x - camera.position.x, rp.y + rs * m.position.y - camera.position.y, rp.z + rs * m.position.z - camera.position.z)
      m.scale.setScalar(Math.min(1 + (BIG - 1) * a, (1.15 * BIG * dist) / dFront))
      const mat = mats[i]
      const away = Math.abs(th)
      mat.opacity = s.fade * (phone ? sst(-0.36, -0.22, th) * (1 - sst(0.22, 0.36, th)) : 1 - sst(1.0, 1.4, away))
      mat.color.setScalar((0.6 + 0.4 * a) * (1 - 0.15 * sst(0.9, 1.4, away)))
      if (P > 0.0005) {
        const ai = sst(0, 0.5, P)
        const bi = sst(0.5 + (0.25 * i) / N, 0.75 + (0.25 * i) / N, P)
        const sl = WL?.slots[i]
        qRing.setFromEuler(eul.set(0, -th, 0))
        vA.copy(win.cL)
        if (sl) vB.copy(win.cL).addScaledVector(vX, (sl.x / win.sz.w - 0.5) * win.wL).addScaledVector(vY, -(sl.y / win.sz.h - 0.5) * win.hL)
        else vB.copy(vA)
        m.position.lerp(vA, ai).lerp(vB, bi)
        m.quaternion.copy(qRing).slerp(win.q, ai)
        const s0 = m.scale.x
        const mx = THREE.MathUtils.lerp(s0, (150 * perPx) / CW, ai)
        const sx = THREE.MathUtils.lerp(mx, sl ? (sl.w / win.sz.w) * win.wL / CW : mx, bi)
        const sy = THREE.MathUtils.lerp(mx, sl ? (sl.h / win.sz.h) * win.hL / CH : mx, bi)
        m.scale.set(sx, sy, mx)
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, s.fade, ai) * (1 - bi * bi)
        mat.color.setScalar(THREE.MathUtils.lerp(mat.color.r, 1, ai))
      }
      m.visible = mat.opacity > 0.02
    }
  })

  const cfg = phone ? PHONE : WIDE
  return (
    <group ref={root} position={cfg.pos as unknown as [number, number, number]} scale={cfg.scale} visible={false}>
      {SKILL_CARDS.map((c, i) => (
        <mesh
          key={c.name}
          ref={(el) => {
            if (el) meshes.current[i] = el
          }}
          geometry={geo}
          material={mats[i]}
        />
      ))}
      <primitive object={win.mesh} />
    </group>
  )
}
