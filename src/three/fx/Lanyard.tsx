import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import { scrollState } from '../../scroll/scroll'
import { motionClock } from '../motionClock'
import { badgeRig } from '../linktreeBadge'
import { usePointerParallax } from '../../hooks/usePointerParallax'
import { buildClaw, matcapTexture, ringGeometry, RING_R, CLAW_S } from './hardware'

const ARM_W = 0.2, ARM_H = 0.32, ARM_TOP = 0.02
const ARM_CARD_Y = -0.22 * CLAW_S, ARM_SLOT_Y = -0.262 * CLAW_S, ARM_SLOT_W = 0.133, ARM_SLOT_H = 0.032
const CARD_TILT = -0.066

const FIGURE_Y = -0.1
const STRAP_W = 0.11
const STRAP_T = 0.014
const SH_W = 0.15
const TWIST = 0
const BACK_W = 0.85
const NAPE_LIFT = 0.04
const WORD_PITCH = 6
const BACK_BRIGHT = 0.75
const PATH: [number, number, number][] = [
  [0, 3.2, -0.53], [0.25, 3.17, -0.43], [0.33, 3.12, -0.2],
  [0.32, 3.09, -0.05], [0.29, 3.05, 0.07], [0.25, 2.95, 0.15], [0.22, 2.85, 0.21], [0.13, 2.65, 0.3], [0.08, 2.5, 0.34], [0.04, 2.37, 0.355], [0, 2.25, 0.36],
]
const BACK_END = 2
const CLIP: [number, number, number] = [0, 2.25, 0.36]
const SHEAR = 0.33
const CLIP_X = CLIP[0] + SHEAR * (CLIP[2] + 0.22)
const AXIS_Z = -0.22

const N = 20
const M = 2 * N + 1
const SLACK = 1.0
const SWAY = 0.014
const SETTLE_A = 0.014, SETTLE_T = 1.4, SETTLE_F = 0.65

const PLOP_LEN = 0.5, PLOP_H = 0.14, PLOP_S = 0.015, FADE_IN = 0.22
const DROP_AT = 0
const DROP_LEN = 0.3
const LAND = 0.35
const FADE_RATE = 12
const K = 40
const C = 6
const K2 = 90
const C2 = 5
const KICK = 1.1
const IDLE_AMP = 0.02
const PARALLAX_ANGLE = 0.03
const H = 1 / 120

const J = 8
const CX = new Float32Array(J + 1), CY = new Float32Array(J + 1), NX = new Float32Array(J + 1), NY = new Float32Array(J + 1), CU = new Float32Array(J + 1)
for (let j = 0; j <= J; j++) {
  const f = (j / J) * Math.PI * 2
  const c = Math.cos(f), s = Math.sin(f)
  const px = Math.sign(c) * Math.abs(c) ** (2 / 3), py = Math.sign(s) * Math.abs(s) ** (2 / 3)
  CX[j] = (STRAP_W / 2) * px
  CY[j] = (STRAP_T / 2) * py
  const gx = Math.sign(px) * px * px / (STRAP_W / 2), gy = Math.sign(py) * py * py / (STRAP_T / 2)
  const gl = Math.hypot(gx, gy) || 1
  NX[j] = gx / gl
  NY[j] = gy / gl
  CU[j] = j <= J / 2 ? j / (J / 2) : (J - j) / (J / 2)
}
const LX = -0.35, LY = 0.6, LZ = 0.75
const LL = Math.hypot(LX, LY, LZ)

export type StrapStyle = 'woven' | 'plain-dark' | 'plain-light'

function strapTexture(style: StrapStyle): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 128
  cv.height = 384
  const g = cv.getContext('2d')!
  const pal = style === 'plain-dark' ? ['#242424', '#141414', '#9a9a9a', '#cfcfcf'] : ['#8c8c8c', '#6a6a6a', '#787878', '#242424']
  g.fillStyle = pal[0]
  g.fillRect(0, 0, 128, 384)
  for (let y = 0; y < 384; y += 4) {
    g.fillStyle = 'rgba(0,0,0,0.13)'
    g.fillRect(0, y, 128, 1.5)
    g.fillStyle = 'rgba(255,255,255,0.06)'
    g.fillRect(0, y + 2, 128, 1)
  }
  g.fillStyle = pal[1]
  g.fillRect(0, 0, 5, 384)
  g.fillRect(59, 0, 10, 384)
  g.fillRect(123, 0, 5, 384)
  g.fillStyle = pal[3]
  g.save()
  g.translate(32, 120)
  g.rotate(-Math.PI / 2)
  g.font = 'italic 900 23px Montserrat, "Arial Black", sans-serif'
  g.textAlign = 'center'
  g.fillText('CONNECT', 0, 8)
  g.restore()
  g.save()
  g.translate(32, 296)
  g.rotate(-Math.PI / 2)
  g.font = '800 11px Montserrat, "Arial Black", sans-serif'
  g.textAlign = 'center'
  g.fillText('LINKEDIN / GITHUB', 0, 4)
  g.restore()
  const t = new THREE.CanvasTexture(cv)
  t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function shadowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 64
  cv.height = 4
  const g = cv.getContext('2d')!
  const gr = g.createLinearGradient(0, 0, 64, 0)
  gr.addColorStop(0, 'rgba(0,0,0,0)')
  gr.addColorStop(0.18, 'rgba(0,0,0,0.5)')
  gr.addColorStop(0.34, 'rgba(0,0,0,0.85)')
  gr.addColorStop(0.66, 'rgba(0,0,0,0.85)')
  gr.addColorStop(0.82, 'rgba(0,0,0,0.5)')
  gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = gr
  g.fillRect(0, 0, 64, 4)
  return new THREE.CanvasTexture(cv)
}

const sat = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export function Lanyard() {
  const group = useRef<THREE.Group>(null)
  const sample = usePointerParallax()

  const rig = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(PATH.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
    const pts = curve.getSpacedPoints(N)
    const split = new THREE.Vector3(...PATH[BACK_END])
    let kb = 1
    let best = 1e9
    pts.forEach((p, i) => { const d = p.distanceTo(split); if (d < best) { best = d; kb = i } })
    kb = Math.max(1, kb)

    const P = new Float32Array(M * 3), Q = new Float32Array(M * 3), T = new Float32Array(M * 3), FIN = new Float32Array(M * 3)
    const FW = new Float32Array(M)
    const LEN = new Float32Array(M - 1)
    for (let i = 0; i <= N; i++) {
      const dx = 0
      T.set([pts[i].x + dx, pts[i].y, pts[i].z], (N + i) * 3)
      T.set([-pts[i].x - dx, pts[i].y, pts[i].z], (N - i) * 3)
      FW[N + i] = FW[N - i] = i >= kb ? 1 : 0.3
    }
    for (let i = 0; i < M - 1; i++) LEN[i] = Math.hypot(T[i * 3 + 3] - T[i * 3], T[i * 3 + 4] - T[i * 3 + 1], T[i * 3 + 5] - T[i * 3 + 2]) * SLACK

    const R = 2 * (M - 1) + 1
    const rp = new Float32Array(R * 3)
    const V = R * (J + 1)
    const sPos = new Float32Array(V * 3), sCol = new Float32Array(V * 3), sUv = new Float32Array(V * 2)
    const idx: number[] = []
    for (let r = 0; r < R - 1; r++)
      for (let j = 0; j < J; j++) {
        const a = r * (J + 1) + j, b = a + 1, c = a + J + 1, d = b + J + 1
        idx.push(a, c, b, b, c, d)
      }
    const strapGeo = new THREE.BufferGeometry()
    strapGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage))
    strapGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3).setUsage(THREE.DynamicDrawUsage))
    strapGeo.setAttribute('uv', new THREE.BufferAttribute(sUv, 2))
    strapGeo.setIndex(idx)
    const shPos = new Float32Array(R * 6), shUv = new Float32Array(R * 4)
    const sidx: number[] = []
    for (let r = 0; r < R - 1; r++) sidx.push(r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2)
    const shGeo = new THREE.BufferGeometry()
    shGeo.setAttribute('position', new THREE.BufferAttribute(shPos, 3).setUsage(THREE.DynamicDrawUsage))
    shGeo.setAttribute('uv', new THREE.BufferAttribute(shUv, 2))
    shGeo.setIndex(sidx)
    for (let r = 0; r < R; r++) shUv.set([0, 0, 1, 0], r * 4)

    const rowW = new Float32Array(R), rowLift = new Float32Array(R), rowT = new Float32Array(R)
    const ra = 2 * (N - kb), rb = 2 * (N + kb)
    for (let r = 0; r < R; r++) {
      const b = r < ra || r > rb ? 0 : sat(Math.min(r - ra, rb - r) / 6)
      rowW[r] = 1 - (1 - BACK_W) * b
      rowLift[r] = NAPE_LIFT * sat(1 - Math.abs(r - 2 * N) / 5)
      rowT[r] = 1 + 0 * sat(1 - Math.abs(r - 2 * N) / 7)
    }
    const base = (color: number) => ({ transparent: true, depthTest: false, depthWrite: false, fog: false, color, side: THREE.FrontSide } as const)
    const tex = strapTexture('woven')
    const hwMat = new THREE.MeshMatcapMaterial({ matcap: matcapTexture(), transparent: true, depthTest: false, depthWrite: false, fog: false })
    const frontMat = new THREE.MeshBasicMaterial({ ...base(0xffffff), map: tex, vertexColors: true })
    const backMat = new THREE.MeshBasicMaterial({ ...base(0xffffff), map: tex, vertexColors: true })
    backMat.color.setScalar(BACK_BRIGHT)
    const shMat = new THREE.MeshBasicMaterial({ ...base(0x000000), map: shadowTexture(), side: THREE.DoubleSide })
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, order: number) => {
      const m = new THREE.Mesh(geo, mat)
      m.renderOrder = order
      m.frustumCulled = false
      return m
    }
    const ring = mk(ringGeometry(), hwMat, 3)
    const claw = buildClaw(hwMat)
    claw.eyeL.renderOrder = 3.1
    claw.eyeR.renderOrder = 2.9
    claw.rest.forEach((m) => claw.group.remove(m))
    const armMat = new THREE.MeshMatcapMaterial({ matcap: matcapTexture(), color: 0x6a6a6a })
    const armClaw = buildClaw(armMat, true)
    armClaw.group.remove(armClaw.eyeL, armClaw.eyeR)
    const armScene = new THREE.Scene()
    armScene.add(armClaw.group)
    const slot = new THREE.Shape()
    slot.moveTo(-0.2, ARM_CARD_Y); slot.lineTo(0.2, ARM_CARD_Y); slot.lineTo(0.2, -0.6); slot.lineTo(-0.2, -0.6); slot.closePath()
    const hole = new THREE.Path()
    const hy = ARM_SLOT_Y, hw = ARM_SLOT_W / 2, hr = ARM_SLOT_H / 2
    hole.moveTo(-hw + hr, hy + hr); hole.lineTo(hw - hr, hy + hr); hole.absarc(hw - hr, hy, hr, Math.PI / 2, -Math.PI / 2, true)
    hole.lineTo(-hw + hr, hy - hr); hole.absarc(-hw + hr, hy, hr, -Math.PI / 2, Math.PI / 2, true)
    slot.holes.push(hole)
    const occ = new THREE.Mesh(new THREE.ShapeGeometry(slot, 16), new THREE.MeshBasicMaterial({ colorWrite: false }))
    occ.renderOrder = -1
    armScene.add(occ)
    const armCam = new THREE.OrthographicCamera(-ARM_W / 2, ARM_W / 2, ARM_TOP, ARM_TOP - ARM_H, 0.1, 20)
    // The matcap derives its view direction from the view position, so the camera must sit away from the origin.
    armCam.position.z = 5
    const arm = { scene: armScene, cam: armCam, mat: armMat, r: null as THREE.WebGLRenderer | null, canvas: null as HTMLCanvasElement | null, w: 0, h: 0 }
    const gcv = document.createElement('canvas')
    const ghostTex = new THREE.CanvasTexture(gcv)
    ghostTex.colorSpace = THREE.SRGBColorSpace
    const ghost = { mesh: new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ghostTex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false })), aspect: 6, tex: ghostTex }
    const drawGhost = () => {
      const FS = 256, sp = -0.02
      const g = gcv.getContext('2d')!
      g.font = `italic 900 ${FS}px Montserrat, "Arial Black", sans-serif`
      const ws = [...'CONNECT'].map((ch) => g.measureText(ch).width)
      gcv.width = Math.ceil(ws.reduce((a, b) => a + b + sp * FS, 0) + 0.1 * FS)
      gcv.height = FS
      g.font = `italic 900 ${FS}px Montserrat, "Arial Black", sans-serif`
      g.fillStyle = '#fff'
      let x = 0
      ;[...'CONNECT'].forEach((ch, i) => { g.fillText(ch, x, FS * 0.8585); x += ws[i] + sp * FS })
      ghost.aspect = gcv.width / gcv.height
      ghostTex.needsUpdate = true
    }
    drawGhost()
    void document.fonts.load('italic 900 256px Montserrat', 'CONNECT').then(drawGhost)
    ghost.mesh.renderOrder = -10
    ghost.mesh.frustumCulled = false
    ghost.mesh.matrixAutoUpdate = false
    const meshes = {
      back: mk(strapGeo, backMat, -1),
      fl: mk(strapGeo, frontMat, 2),
      fr: mk(strapGeo, frontMat, 5),
      sl: mk(shGeo, shMat, 4),
      sr: mk(shGeo, shMat, 4),
    }
    return { P, Q, T, FIN, FW, LEN, kb, R, rp, rowW, rowLift, rowT, ring, claw, hwMat, arm, ghost, sPos, sCol, sUv, sGeo: strapGeo, shPos, shGeo, frontMat, backMat, shMat, meshes, tex, style: 'woven' as StrapStyle }
  }, [])

  const sim = useMemo(() => {
    const { P, Q, T, FIN, FW } = rig
    const reset = () => {
      for (let i = 0; i < M; i++) {
        const sg = i < N ? -1 : 1
        P[i * 3] = T[i * 3] + sg * 0.05
        P[i * 3 + 1] = T[i * 3 + 1] + 0.12 * FW[i]
        P[i * 3 + 2] = T[i * 3 + 2] + 0.1 * FW[i]
      }
      Q.set(P)
      P.set(CLIP, 0); P.set(CLIP, (M - 1) * 3); Q.set(CLIP, 0); Q.set(CLIP, (M - 1) * 3)
    }
    const step = (tt: number, wind: number) => {
      const ts = tt - LAND
      const settle = ts > 0 ? Math.exp(-ts / SETTLE_T) * Math.sin(2 * Math.PI * SETTLE_F * ts) : 0
      for (let i = 1; i < M - 1; i++) {
        const o = i * 3
        const env = Math.sin((Math.PI * i) / (M - 1))
        P[o] = T[o] + wind * SWAY * FW[i] * env * Math.sin(tt * 0.9 + i * 0.05)
        P[o + 1] = T[o + 1] + wind * SETTLE_A * FW[i] * env * settle
        P[o + 2] = T[o + 2]
      }
      P.set(CLIP, 0); P.set(CLIP, (M - 1) * 3)
    }
    const kick = () => {}
    reset()
    for (let i = 0; i < 360; i++) step(0, 0)
    FIN.set(P)
    reset()
    return { reset, step, kick }
  }, [rig])

  const build = useMemo(() => {
    const { P, R, rp, sPos, sCol, sUv, shPos, sGeo, shGeo, rowW, rowLift, rowT, kb } = rig
    let vcum: Float32Array | null = null
    const twA = 2 * (N + rig.kb)
    return (first: boolean) => {
      for (let i = 0; i < M; i++) {
        const p1 = i * 3
        for (let a = 0; a < 3; a++) rp[2 * p1 + a] = P[p1 + a]
        if (i < M - 1) {
          const p0 = Math.max(i - 1, 0) * 3, p2 = p1 + 3, p3 = Math.min(i + 2, M - 1) * 3
          for (let a = 0; a < 3; a++) rp[2 * p1 + 3 + a] = (-P[p0 + a] + 9 * P[p1 + a] + 9 * P[p2 + a] - P[p3 + a]) / 16
        }
      }
      for (let r = 0; r < R; r++) rp[r * 3] += SHEAR * (rp[r * 3 + 2] + 0.22)
      if (first) vcum = new Float32Array(R)
      for (let r = 0; r < R; r++) {
        const a = Math.max(0, r - 1) * 3, b = Math.min(R - 1, r + 1) * 3, c = r * 3
        let tx = rp[b] - rp[a], ty = rp[b + 1] - rp[a + 1], tz = rp[b + 2] - rp[a + 2]
        const tl = Math.hypot(tx, ty, tz) || 1
        tx /= tl; ty /= tl; tz /= tl
        let nx = rp[c], nz = rp[c + 2] - AXIS_Z
        const nl = Math.hypot(nx, nz) || 1
        const tilt = 0.15 + 0.35 * sat((rp[c + 1] - 2.8) / 0.3)
        const hc = Math.sqrt(1 - tilt * tilt)
        nx = (nx / nl) * hc; nz = (nz / nl) * hc
        let ny = tilt
        const dn = nx * tx + ny * ty + nz * tz
        nx -= dn * tx; ny -= dn * ty; nz -= dn * tz
        const nn = Math.hypot(nx, ny, nz) || 1
        nx /= nn; ny /= nn; nz /= nn
        let wx = ty * nz - tz * ny, wy = tz * nx - tx * nz, wz = tx * ny - ty * nx
        const wl = Math.hypot(wx, wy, wz) || 1
        wx /= wl; wy /= wl; wz /= wl
        if (r > twA) {
          const ph = TWIST * Math.sin((Math.PI * (r - twA)) / (R - 1 - twA)), cs = Math.cos(ph), sn = Math.sin(ph)
          const w2x = wx * cs + nx * sn, w2y = wy * cs + ny * sn, w2z = wz * cs + nz * sn
          nx = nx * cs - wx * sn; ny = ny * cs - wy * sn; nz = nz * cs - wz * sn
          wx = w2x; wy = w2y; wz = w2z
        }
        const er = sat((r - (R - 1 - 14)) / 10) - sat((14 - r) / 10)
        const fo = er * STRAP_T * 0.6
        const wL = (wx * LX + wy * LY + wz * LZ) / LL, nL = (nx * LX + ny * LY + nz * LZ) / LL
        if (first && vcum && r > 0) vcum[r] = vcum[r - 1] + Math.hypot(rp[c] - rp[c - 3], rp[c + 1] - rp[c - 2], rp[c + 2] - rp[c - 1])
        for (let j = 0; j <= J; j++) {
          const v = r * (J + 1) + j
          const cx = CX[j] * rowW[r]
          const cy = CY[j] * rowT[r]
          sPos[v * 3] = rp[c] + wx * cx + nx * (cy + fo)
          sPos[v * 3 + 1] = rp[c + 1] + wy * cx + ny * (cy + fo) + rowLift[r]
          sPos[v * 3 + 2] = rp[c + 2] + wz * cx + nz * (cy + fo)
          const sh = 0.55 + 0.45 * Math.max(0, NX[j] * wL + NY[j] * nL)
          const sd = r < 2 * (N - kb) ? 2 * (N - kb) - r : r > 2 * (N + kb) ? r - 2 * (N + kb) : 0
          const shade = (NY[j] < -0.2 ? sh * 0.85 : sh) * (1 - 0.45 * sat((r - (R - 1 - 5)) / 5)) * (sd > 0 ? BACK_BRIGHT + (1 - BACK_BRIGHT) * sat(sd / 16) : 1)
          sCol[v * 3] = sCol[v * 3 + 1] = sCol[v * 3 + 2] = shade
          if (first && vcum) { sUv[v * 2] = j <= J / 2 ? 0.5 * CU[j] : 0.5 + 0.5 * CU[j]; sUv[v * 2 + 1] = -vcum[r] / (STRAP_W * WORD_PITCH) }
        }
        const s = r * 6
        const sdr = r < 2 * (N - kb) ? 2 * (N - kb) - r : r > 2 * (N + kb) ? r - 2 * (N + kb) : 0
        const shw = SH_W * (1 - 0.7 * Math.abs(er)) * sat(sdr / 8)
        shPos[s] = rp[c] - wx * shw; shPos[s + 1] = rp[c + 1] - wy * shw - 0.05; shPos[s + 2] = rp[c + 2] - wz * shw
        shPos[s + 3] = rp[c] + wx * shw; shPos[s + 4] = rp[c + 1] + wy * shw - 0.05; shPos[s + 5] = rp[c + 2] + wz * shw
      }
      sGeo.attributes.position.needsUpdate = true
      sGeo.attributes.color.needsUpdate = true
      if (first) sGeo.attributes.uv.needsUpdate = true
      shGeo.attributes.position.needsUpdate = true
    }
  }, [rig])

  const st = useRef({ t: 0, simT: 0, th: 0, om: 0, th2: 0, om2: 0, vis: 0, kicked: false, fin: false, was: false, devT: -1, x: 1e9, y: 1e9, r: 1e9, r2: 1e9, o: -1, p: 0, ppu: 0, el: null as HTMLElement | null })
  const scratch = useMemo(() => ({ clip: new THREE.Vector3(), pv: new THREE.Vector3(), pw: new THREE.Vector3(), pr: new THREE.Vector3(), qz: new THREE.Quaternion(), zax: new THREE.Vector3(0, 0, 1), gp: new THREE.Vector3(), gv: new THREE.Vector3(), gs: new THREE.Vector3(), gl: new THREE.Matrix4() }), [])

  useFrame((state, dtRaw) => {
    const g = group.current
    if (!g) return
    const store = useAppStore.getState()
    const s = st.current
    const dt = Math.min(dtRaw, 0.1)
    const calm = store.motionPaused || store.quality.reducedMotion
    const active = store.section === 'linktree' && store.view === 'overview'
    const arrived = active && scrollState.current > 0.985
    const dev = import.meta.env.DEV ? (window as unknown as { __lt?: { t: number | null; strap?: StrapStyle; out?: object } }).__lt : undefined

    if (dev?.strap && dev.strap !== rig.style) {
      rig.style = dev.strap
      const t = strapTexture(dev.strap)
      rig.frontMat.map = t; rig.backMat.map = t
      rig.frontMat.needsUpdate = rig.backMat.needsUpdate = true
    }

    if (!arrived) { s.t = 0; s.was = false }
    else if (calm) s.t = 99
    else s.t += dt
    if (arrived && !s.was) { s.was = true; s.simT = 0; s.th = s.om = s.th2 = s.om2 = 0; s.kicked = false; sim.reset() }
    const scrub = dev && typeof dev.t === 'number' && arrived
    if (scrub && dev!.t !== s.devT) { s.devT = dev!.t!; s.simT = 0; s.th = s.om = s.th2 = s.om2 = 0; s.kicked = false; sim.reset() }
    if (scrub) s.t = dev!.t!

    s.vis += ((arrived ? 1 : 0) - s.vis) * (arrived ? 1 : 1 - Math.exp(-dt * FADE_RATE))

    const parx = calm || scrub ? 0 : sample(dt, true, false).x
    if (arrived) {
      if (calm) {
        if (!s.fin) { rig.P.set(rig.FIN); s.fin = true }
        s.th = s.om = s.th2 = s.om2 = 0
      } else {
        s.fin = false
        let n = 0
        while (s.simT < s.t - 1e-9 && n++ < 400) {
          const tt = s.simT + H
          sim.step(tt, 1)
          if (tt >= LAND) {
            if (!s.kicked) { s.om = KICK; s.kicked = true; sim.kick() }
            const eq = IDLE_AMP * Math.sin(tt * 0.55) + parx * PARALLAX_ANGLE
            s.om += (-K * (s.th - eq) - C * s.om) * H
            s.th += s.om * H
            s.om2 += (-K2 * (s.th2 - s.th) - C2 * s.om2) * H
            s.th2 += s.om2 * H
          }
          s.simT = tt
        }
      }
    }

    const sp = 1
    const visible = s.vis > 0.01 && sp > 0
    const { meshes, kb } = rig
    if (visible) { build(!s.p); s.p = 1 }
    for (const m of Object.values(meshes)) m.visible = visible
    if (visible) {
      const nF = N - kb
      const cnt = Math.min(2 * nF, Math.ceil(sp * 2 * nF))
      const a0 = 2 * (N - kb), a1 = 2 * (N + kb)
      meshes.back.userData.range = [(a0 - 1) * J * 6, (a1 - a0 + 2) * J * 6]
      meshes.fr.userData.range = [a1 * J * 6, cnt * J * 6]
      meshes.fl.userData.range = [(a0 - cnt) * J * 6, cnt * J * 6]
      meshes.sr.userData.range = [a1 * 6, cnt * 6]
      meshes.sl.userData.range = [(a0 - cnt) * 6, cnt * 6]
      const o = s.vis * (calm || !arrived ? 1 : sat(s.t / FADE_IN))
      if (rig.frontMat.opacity !== o) { rig.frontMat.opacity = o; rig.backMat.opacity = o * 0.9; rig.shMat.opacity = o }
    }

    const breath = 1 + Math.sin(motionClock.t * 1.6) * 0.006
    const pl = arrived ? sat(s.t / PLOP_LEN) : 1
    const d = pl >= 1 ? 0 : (1 - pl) * (1 - pl) * (1 - pl)
    g.position.y = FIGURE_Y + PLOP_H * d
    g.scale.setScalar(breath * (1 + PLOP_S * d))
    g.updateMatrixWorld(true)

    const { ring, claw, hwMat } = rig
    const el = badgeRig.el
    const u = calm || !arrived ? 1 : sat((s.t - DROP_AT) / DROP_LEN)
    const hwOn = s.vis > 0.01 && u > 0
    ring.visible = claw.group.visible = hwOn
    if (hwOn) {
      const cq = state.camera.quaternion
      ring.position.set(CLIP_X, CLIP[1] - RING_R, CLIP[2])
      ring.quaternion.copy(cq)
      claw.group.position.set(CLIP_X, CLIP[1] - 2 * RING_R, CLIP[2])
      claw.group.quaternion.copy(cq).multiply(scratch.qz.setFromAxisAngle(scratch.zax, -s.th))
      const o = sat(u * 1.5) * s.vis
      if (hwMat.opacity !== o) hwMat.opacity = o
    }
    const gm = rig.ghost.mesh
    const gOn = s.vis > 0.01
    gm.visible = gOn
    if (gOn) {
      const W = state.size.width, Hh = state.size.height, vh = Hh / 100
      const fs = 36 * vh, gw = fs * rig.ghost.aspect, a = (7 * Math.PI) / 180
      const px = -9 * vh + (gw / 2) * Math.cos(a), py = 36 * vh + fs / 2 - (gw / 2) * Math.sin(a)
      const inv = state.camera.projectionMatrixInverse
      const nx = (px / W) * 2 - 1, ny = 1 - (py / Hh) * 2, D = 30
      scratch.gp.set(nx, ny, 0.5).applyMatrix4(inv); let k = D / -scratch.gp.z; scratch.gp.set(scratch.gp.x * k, scratch.gp.y * k, -D)
      scratch.gv.set(nx + 0.01, ny, 0.5).applyMatrix4(inv); k = D / -scratch.gv.z
      const upp = ((scratch.gv.x * k - scratch.gp.x) / 0.01) * (2 / W)
      scratch.gs.set(gw * upp, fs * upp, 1)
      scratch.gl.compose(scratch.gp, scratch.qz.setFromAxisAngle(scratch.zax, a), scratch.gs)
      gm.matrix.multiplyMatrices(state.camera.matrixWorld, scratch.gl)
      gm.matrixWorldNeedsUpdate = true
      const go = 0.008 * s.vis
      const gmat = gm.material as THREE.MeshBasicMaterial
      if (gmat.opacity !== go) gmat.opacity = go
    }
    if (!el) return
    if (el !== s.el) { s.el = el; s.x = s.y = s.r = s.r2 = 1e9; s.o = -1; s.ppu = 0 }
    if (!arrived) {
      const fo = s.vis > 0.01 ? s.vis : 0
      if (s.o !== fo) { el.style.opacity = fo.toFixed(3); s.o = fo }
      return
    }
    state.camera.updateMatrixWorld()
    scratch.pv.set(CLIP_X, CLIP[1] - 2 * RING_R, CLIP[2]).applyMatrix4(g.matrixWorld)
    scratch.pw.copy(scratch.pv).project(state.camera)
    const x = (scratch.pw.x * 0.5 + 0.5) * state.size.width
    const y = (0.5 - scratch.pw.y * 0.5) * state.size.height
    scratch.pr.set(state.camera.matrixWorld.elements[0], state.camera.matrixWorld.elements[1], state.camera.matrixWorld.elements[2]).add(scratch.pv).project(state.camera)
    const ppu = Math.abs((scratch.pr.x - scratch.pw.x) * 0.5 * state.size.width)
    if (Math.abs(ppu - s.ppu) > 0.05) { el.style.setProperty('--ppu', ppu.toFixed(2)); s.ppu = ppu }
    if (dev) dev.out = { t: s.t, th: s.th }
    if (dev) (dev as unknown as { dbg?: object }).dbg = { sim, P: rig.P, M }

    const settle = 0
    const op = calm ? 1 : sat(u * 1.5)
    if (Math.abs(x - s.x) > 0.05 || Math.abs(y + settle - s.y) > 0.05 || Math.abs(s.th - s.r) > 1e-5) {
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y + settle).toFixed(1)}px) translate(-50%, 0) rotate(${s.th.toFixed(4)}rad)`
      s.x = x; s.y = y + settle; s.r = s.th
    }
    const card = badgeRig.card
    if (card && Math.abs(s.th2 - s.th - s.r2) > 1e-5) { s.r2 = s.th2 - s.th; card.style.rotate = `${(s.r2 + CARD_TILT).toFixed(4)}rad` }
    if (Math.abs(op - s.o) > 0.004) { el.style.opacity = op.toFixed(3); s.o = op }

    const A = rig.arm
    const ac = badgeRig.arm
    if (ac && hwOn) {
      if (A.canvas !== ac) { A.r?.dispose(); A.r = new THREE.WebGLRenderer({ canvas: ac, alpha: true, antialias: true }); A.r.setClearColor(0x000000, 0); A.canvas = ac; A.w = 0 }
      const q = Math.max(16, Math.ceil(ppu / 16) * 16)
      const w = Math.max(2, Math.round(ARM_W * q)), h = Math.max(2, Math.round(ARM_H * q))
      if (w !== A.w || h !== A.h) { A.r!.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); A.r!.setSize(w, h, false); A.w = w; A.h = h }
      if (card) ac.style.rotate = card.style.rotate
      A.r!.render(A.scene, A.cam)
    }
  })

  useEffect(() => () => { rig.arm.r?.dispose(); rig.arm.r = null; rig.arm.canvas = null }, [rig])

  useMemo(() => {
    for (const m of Object.values(rig.meshes)) {
      m.onBeforeRender = () => {
        const r = m.userData.range as number[] | undefined
        if (r) m.geometry.setDrawRange(r[0], r[1])
      }
    }
  }, [rig])

  return (
    <>
      <group ref={group} position={[0, FIGURE_Y, 0]}>
        {Object.values(rig.meshes).map((m, i) => (
          <primitive key={i} object={m} />
        ))}
        <primitive object={rig.ring} />
        <primitive object={rig.claw.group} />
      </group>
    </>
  )
}
