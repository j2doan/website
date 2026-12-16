import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import { motionClock } from '../motionClock'
import { spellKick } from '../spellKick'

const N = 9
const NS = 10
const W = 0.95
const H = 1.3
const RC = 0.45
const STACK = 0.02
const TILT = Math.PI / 8
const BOOK = new THREE.Vector3(0.4, 0.85, 1.1)
const VPP = (NS + 1) * 2

const hash = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x) }
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const ease = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * p)

function writePage(pos: Float32Array, o: number, root: number, lag: number, dirp: number, curve: number, lift: number) {
  let x = 0
  let y = lift
  for (let c = 0; c <= NS; c++) {
    const i = (o + c * 2) * 3
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = -H / 2
    pos[i + 3] = x; pos[i + 4] = y; pos[i + 5] = H / 2
    const sm = (c + 0.5) / NS
    const a = root - dirp * lag * Math.pow(sm, 1.3) + curve * sm * sm
    x += (W / NS) * Math.cos(a)
    y += (W / NS) * Math.sin(a)
  }
}

function pageIndices(pages: number) {
  const fill: number[] = []
  const line: number[] = []
  for (let p = 0; p < pages; p++) {
    const b = p * VPP
    for (let c = 0; c < NS; c++) {
      const a = b + c * 2
      fill.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      line.push(a, a + 2, a + 1, a + 3)
    }
    line.push(b, b + 1, b + NS * 2, b + NS * 2 + 1)
  }
  return { fill, line }
}

type Sh = { l?: number[][]; d?: number[][] }
const SGA: Sh[] = [
  { l: [[0.1, 0.88, 0.3, 0.88, 0.3, 0.4, 0.3, 0.2, 0.55, 0.15, 0.75, 0.2, 0.8, 0.5]] },
  { l: [[0.12, 0.88, 0.85, 0.88], [0.4, 0.15, 0.85, 0.88]] },
  { l: [[0.5, 0.4, 0.5, 0.78, 0.58, 0.88]], d: [[0.5, 0.18]] },
  { l: [[0.1, 0.2, 0.9, 0.2], [0.1, 0.3, 0.9, 0.85]] },
  { l: [[0.15, 0.15, 0.15, 0.85, 0.85, 0.85]], d: [[0.8, 0.3]] },
  { l: [[0.15, 0.22, 0.85, 0.22]], d: [[0.2, 0.4], [0.5, 0.4], [0.8, 0.4]] },
  { l: [[0.58, 0.15, 0.58, 0.85], [0.3, 0.5, 0.58, 0.5]] },
  { l: [[0.1, 0.2, 0.9, 0.2], [0.1, 0.4, 0.9, 0.4], [0.5, 0.4, 0.5, 0.9]] },
  { l: [[0.5, 0.15, 0.5, 0.4], [0.5, 0.6, 0.5, 0.85]] },
  { d: [[0.5, 0.2], [0.5, 0.5], [0.5, 0.8]] },
  { l: [[0.5, 0.2, 0.5, 0.85], [0.25, 0.5, 0.75, 0.5]] },
  { l: [[0.28, 0.15, 0.28, 0.85]], d: [[0.62, 0.4], [0.62, 0.7]] },
  { l: [[0.15, 0.85, 0.85, 0.85, 0.85, 0.22]], d: [[0.2, 0.22]] },
  { l: [[0.65, 0.42, 0.3, 0.9]], d: [[0.55, 0.2]] },
  { l: [[0.2, 0.2, 0.8, 0.2, 0.4, 0.9]] },
  { l: [[0.3, 0.45, 0.3, 0.85], [0.7, 0.15, 0.7, 0.6]], d: [[0.3, 0.2], [0.7, 0.85]] },
  { l: [[0.2, 0.42, 0.8, 0.42, 0.8, 0.9, 0.2, 0.9]], d: [[0.5, 0.18]] },
  { d: [[0.3, 0.35], [0.3, 0.75], [0.7, 0.35], [0.7, 0.75]] },
  { l: [[0.3, 0.1, 0.3, 0.55, 0.7, 0.55, 0.7, 0.9]] },
  { l: [[0.2, 0.2, 0.8, 0.2, 0.8, 0.7]], d: [[0.8, 0.88]] },
  { l: [[0.15, 0.55, 0.85, 0.55]], d: [[0.35, 0.3], [0.65, 0.3]] },
  { l: [[0.5, 0.15, 0.5, 0.5], [0.2, 0.5, 0.8, 0.5], [0.2, 0.85, 0.8, 0.85]] },
  { d: [[0.5, 0.3], [0.25, 0.72], [0.75, 0.72]] },
  { l: [[0.75, 0.2, 0.3, 0.9], [0.3, 0.25, 0.4, 0.35]] },
  { l: [[0.35, 0.2, 0.35, 0.9], [0.65, 0.2, 0.65, 0.9]] },
  { l: [[0.2, 0.9, 0.2, 0.45, 0.28, 0.2, 0.5, 0.15, 0.72, 0.2, 0.8, 0.45, 0.8, 0.9]] },
]
const NG = SGA.length
const CELL = 64

function makeRuneAtlas() {
  const c = document.createElement('canvas')
  c.width = NG * CELL; c.height = CELL
  const ctx = c.getContext('2d')!
  ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'
  const m = 10
  const q = CELL - 2 * m
  SGA.forEach((g, i) => {
    const X = (v: number) => i * CELL + m + v * q
    const Y = (v: number) => m + v * q
    g.l?.forEach((pl) => {
      ctx.beginPath()
      ctx.moveTo(X(pl[0]), Y(pl[1]))
      for (let k = 2; k < pl.length; k += 2) ctx.lineTo(X(pl[k]), Y(pl[k + 1]))
      ctx.stroke()
    })
    g.d?.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(X(x), Y(y), 3.4, 0, Math.PI * 2); ctx.fill() })
  })
  const t = new THREE.CanvasTexture(c)
  t.minFilter = THREE.LinearFilter
  t.generateMipmaps = false
  return t
}

function makePageTexture() {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 168
  const ctx = c.getContext('2d')!
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3
  ctx.strokeRect(3, 3, 122, 162)
  ctx.lineWidth = 2
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(20, 30 + i * 18); ctx.lineTo(108 - (i % 3) * 18, 30 + i * 18); ctx.stroke() }
  return new THREE.CanvasTexture(c)
}

const RUNE_VERT = `
attribute float aG; attribute float aPh;
uniform float uPx; uniform float uFade; uniform float uTime;
varying float vG; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 0.42 * uPx / max(-mv.z, 0.1);
  float arg = uTime * 0.14 + aPh;
  float cyc = floor(arg);
  float u = arg - cyc;
  vG = floor(26.0 * fract(sin(cyc * 12.9898 + aPh * 78.233) * 43758.5453));
  float w = sin(3.14159 * u);
  vA = uFade * 0.95 * w * w;
}`
const RUNE_FRAG = `
uniform sampler2D uMap; varying float vG; varying float vA;
void main(){
  vec2 uv = vec2((gl_PointCoord.x + floor(vG + 0.5)) / 26.0, 1.0 - gl_PointCoord.y);
  float a = texture2D(uMap, uv).r * vA;
  if (a < 0.02) discard;
  gl_FragColor = vec4(vec3(0.9), a);
}`
const vSz = new THREE.Vector2()
const RUNE_CSS = 0.5
const RUNES = { high: 9, medium: 6, low: 4 }
const FLOATS = { high: 4, medium: 3, low: 2 }

export function SpellBook() {
  const quality = useAppStore((s) => s.quality)
  return <SpellBookScene tier={quality.tier} reduced={quality.reducedMotion} />
}

function SpellBookScene({ tier, reduced }: { tier: 'high' | 'medium' | 'low'; reduced: boolean }) {
  const size = useThree((s) => s.size)
  const phone = size.width <= 720
  const fx = !phone
  const RN = fx ? RUNES[tier] : 0
  const NF = fx ? FLOATS[tier] : 0

  const S = useMemo(() => {
    const noRay = (o: THREE.Object3D) => { o.raycast = () => {}; o.frustumCulled = false; return o }
    const root = new THREE.Group()
    root.visible = false
    const bookG = new THREE.Group()
    root.add(bookG)

    const pagePos = new Float32Array(N * VPP * 3)
    const idx = pageIndices(N)
    const pageGeo = new THREE.BufferGeometry()
    const pageAttr = new THREE.BufferAttribute(pagePos, 3)
    pageAttr.setUsage(THREE.DynamicDrawUsage)
    pageGeo.setAttribute('position', pageAttr)
    pageGeo.setIndex(idx.fill)
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', pageAttr)
    lineGeo.setIndex(idx.line)
    const pageMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
    const lineMat = new THREE.LineBasicMaterial({ color: '#f2f2f2', transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false })
    const pm = noRay(new THREE.Mesh(pageGeo, pageMat))
    const pl = noRay(new THREE.LineSegments(lineGeo, lineMat))
    pm.renderOrder = pl.renderOrder = 1
    bookG.add(pm, pl)

    const covPos = new Float32Array(2 * VPP * 3)
    writePage(covPos, 0, RC - 0.05, 0, 1, 0.1, -0.012)
    writePage(covPos, VPP, Math.PI - RC + 0.05, 0, 1, -0.1, -0.012)
    const covIdx = pageIndices(2)
    const covGeo = new THREE.BufferGeometry()
    covGeo.setAttribute('position', new THREE.BufferAttribute(covPos, 3))
    covGeo.setIndex(covIdx.fill)
    const covLineGeo = new THREE.BufferGeometry()
    covLineGeo.setAttribute('position', covGeo.getAttribute('position'))
    covLineGeo.setIndex(covIdx.line)
    const covMat = new THREE.MeshBasicMaterial({ color: '#3a3a3a', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: true, toneMapped: false })
    const covLineMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false })
    const cm = noRay(new THREE.Mesh(covGeo, covMat))
    const cl = noRay(new THREE.LineSegments(covLineGeo, covLineMat))
    cm.renderOrder = cl.renderOrder = 2
    bookG.add(cm, cl)
    const spineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.02, -H / 2 - 0.03), new THREE.Vector3(0, -0.02, H / 2 + 0.03)])
    bookG.add(noRay(new THREE.Line(spineGeo, covLineMat)))
    bookG.position.copy(BOOK)
    bookG.rotation.order = 'YXZ'
    bookG.rotation.set(TILT, 0.4 + Math.PI, 0)

    const fxG = new THREE.Group()
    root.add(fxG)
    const disposables: { dispose(): void }[] = [pageGeo, lineGeo, pageMat, lineMat, covGeo, covLineGeo, covMat, covLineMat, spineGeo]

    const runePos = new Float32Array(RN * 3)
    const runeG = new Float32Array(RN)
    const runePh = new Float32Array(RN)
    for (let i = 0; i < RN; i++) { runeG[i] = 0; runePh[i] = i / RN + i * 0.013 }
    const runeGeo = new THREE.BufferGeometry()
    const rpA = new THREE.BufferAttribute(runePos, 3); rpA.setUsage(THREE.DynamicDrawUsage)
    runeGeo.setAttribute('position', rpA)
    runeGeo.setAttribute('aG', new THREE.BufferAttribute(runeG, 1))
    runeGeo.setAttribute('aPh', new THREE.BufferAttribute(runePh, 1))
    const atlas = makeRuneAtlas()
    const runeMat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: atlas }, uPx: { value: 1 }, uFade: { value: 0 }, uTime: { value: 0 } },
      vertexShader: RUNE_VERT, fragmentShader: RUNE_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })
    const runes = noRay(new THREE.Points(runeGeo, runeMat))
    // Read the real target height: gl.getPixelRatio() changes with the adaptive dpr and made the runes resize.
    runes.onBeforeRender = (rd, _s, cam) => {
      const rt = rd.getRenderTarget()
      const h = rt ? rt.height : rd.getDrawingBufferSize(vSz).y
      runeMat.uniforms.uPx.value = (RUNE_CSS * h) / (2 * Math.tan((((cam as THREE.PerspectiveCamera).fov ?? 45) * Math.PI) / 360))
    }
    fxG.add(runes)
    disposables.push(runeGeo, runeMat, atlas)

    const fpTex = makePageTexture()
    const fpGeo = new THREE.PlaneGeometry(0.5, 0.65)
    const fpMat = new THREE.MeshBasicMaterial({ map: fpTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })
    const fp = new THREE.InstancedMesh(fpGeo, fpMat, NF)
    for (let i = 0; i < NF; i++) fp.setColorAt(i, new THREE.Color(0.5, 0.5, 0.5))
    fp.count = NF
    noRay(fp)
    fxG.add(fp)
    disposables.push(fpTex, fpGeo, fpMat)

    return {
      root, bookG, fxG, pagePos, pageAttr, pageMat, lineMat, covMat, covLineMat,
      runeMat, runes, runePos, rpA, fp, fpMat, disposables,
      side: new Uint8Array(N), t0: new Float32Array(N).fill(-1), dur: new Float32Array(N), dirp: new Int8Array(N), from: new Uint8Array(N),
      fade: 0, nextBurst: 0, kick: spellKick.n, wasOn: false, tmpC: new THREE.Color(),
      dummy: new THREE.Object3D(),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [RN, NF, fx])

  useEffect(() => () => { S.disposables.forEach((d) => d.dispose()); S.fp.dispose() }, [S])

  useFrame((_, dtRaw) => {
    const st = useAppStore.getState()
    const off = import.meta.env.DEV && (window as unknown as { __noSpell?: boolean }).__noSpell
    const target = st.section === 'education' && st.view !== 'detail' && !off ? 1 : 0
    const dt = Math.min(dtRaw, 0.1)
    const still = reduced || st.motionPaused
    S.fade += (target - S.fade) * (still ? 1 : 1 - Math.exp(-dt * 3))
    if (Math.abs(S.fade - target) < 0.01) S.fade = target
    const on = S.fade > 0.005
    S.root.visible = on
    if (!on) {
      if (S.wasOn) {
        S.wasOn = false
        for (let k = 0; k < N; k++) { S.t0[k] = -1; S.side[k] = 0 }
      }
      return
    }
    if (!S.wasOn) { S.wasOn = true; S.nextBurst = motionClock.t + 0.5; S.side.fill(0); S.kick = spellKick.n }
    const t = still ? 0 : motionClock.t
    const f = S.fade

    S.fxG.visible = fx
    S.pageMat.opacity = 0.022 * f
    S.lineMat.opacity = 0.8 * f
    S.covMat.opacity = 0.97 * f
    S.covLineMat.opacity = 0.95 * f

    const bob = still ? 0 : Math.sin(t * 1.1) * 0.05 + Math.sin(t * 0.37) * 0.02
    S.bookG.position.set(BOOK.x, BOOK.y + bob, BOOK.z)
    S.bookG.rotation.set(TILT + (still ? 0 : Math.sin(t * 0.8) * 0.025), 0.4 + Math.PI + (still ? 0 : Math.sin(t * 0.5) * 0.03), 0)

    if (import.meta.env.DEV && (window as unknown as { __spellBurst?: boolean }).__spellBurst) { (window as unknown as { __spellBurst?: boolean }).__spellBurst = false; S.nextBurst = t }
    if (spellKick.n !== S.kick) { S.kick = spellKick.n; S.nextBurst = t }
    if (!still && t >= S.nextBurst) {
      let rightCount = 0
      for (let k = 0; k < N; k++) if (S.side[k] === 0 && S.t0[k] < 0) rightCount++
      const leftCount = N - rightCount
      const forward = rightCount >= 3 && (leftCount < 3 || Math.random() < 0.7)
      const avail = forward ? rightCount : leftCount
      const n = Math.min(avail, 3 + Math.floor(Math.random() * 4))
      let when = t
      for (let j = 0; j < n; j++) {
        const k = forward ? N - rightCount + j : leftCount - 1 - j
        S.from[k] = forward ? 0 : 1
        S.dirp[k] = forward ? 1 : -1
        S.t0[k] = when
        S.dur[k] = rnd(0.7, 1.2)
        when += rnd(0.06, 0.16)
      }
      S.nextBurst = t + rnd(4, 9) + 1.2 + n * 0.1
    }

    const pp = S.pagePos
    for (let k = 0; k < N; k++) {
      const aR = RC + STACK * (N - k)
      const aL = Math.PI - RC - STACK * (k + 1)
      let root = S.side[k] ? aL : aR
      let lag = 0
      let lift = 0
      let dirp = 1
      const tt0 = S.t0[k]
      if (tt0 >= 0) {
        const el = t - tt0
        const d = S.dur[k]
        dirp = S.dirp[k]
        const A = S.from[k] ? aL : aR
        const B = S.from[k] ? aR : aL
        if (el >= 0) {
          const p = Math.min(1, el / d)
          let q = ease(p) + 0.05 * Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.5) / 0.5)))
          let flutter = 0
          if (el > d) {
            const tau = (el - d) / 0.55
            if (tau >= 1) {
              S.t0[k] = -1
              S.side[k] = S.from[k] ? 0 : 1
              q = 1
              root = S.side[k] ? aL : aR
            } else {
              const damp = (1 - tau) * (1 - tau)
              q = 1 + 0.018 * Math.sin(tau * Math.PI * 3) * damp
              flutter = 0.12 * Math.sin(tau * Math.PI * 2.5) * damp
            }
          }
          if (S.t0[k] >= 0) {
            root = A + (B - A) * q
            lag = 0.95 * Math.sin(Math.PI * p) + flutter
            lift = 0.07 * Math.sin(Math.PI * p)
          }
        } else root = S.from[k] ? aL : aR
      }
      writePage(pp, k * VPP, root, lag, dirp, 0.14 * Math.cos(root), lift)
    }
    S.pageAttr.needsUpdate = true

    if (!fx) return
    S.runeMat.uniforms.uTime.value = t
    S.runeMat.uniforms.uFade.value = f
    for (let i = 0; i < RN; i++) {
      const arg = t * 0.14 + i / RN + i * 0.013
      const c = Math.floor(arg)
      const u = arg - c
      const side = hash(i, c + 3) < 0.5 ? -1 : 1
      S.runePos[i * 3] = BOOK.x + (hash(i, c) - 0.5) * 1.0 + side * (0.3 + 1.1 * hash(i, c + 1)) * u
      S.runePos[i * 3 + 1] = BOOK.y + 0.45 + (1.1 + 1.0 * hash(i, c + 2)) * u + Math.sin(t * 0.8 + i) * 0.05
      S.runePos[i * 3 + 2] = BOOK.z - 0.1 + (hash(i, c + 4) - 0.5) * 0.5
    }
    S.rpA.needsUpdate = true
    for (let i = 0; i < NF; i++) {
      const a = (i / NF) * Math.PI * 2 + 0.8 + t * 0.08
      S.dummy.position.set(BOOK.x + Math.cos(a) * 1.5, BOOK.y + 0.2 + Math.sin(a * 2 + i) * 0.5 + Math.sin(t * 0.5 + i * 1.9) * 0.12, BOOK.z - 0.2 + Math.sin(a) * 0.6)
      S.dummy.rotation.set(-0.4, t * 0.25 + i * 1.3, 0.3 * Math.sin(t * 0.4 + i))
      S.dummy.scale.setScalar(1)
      S.dummy.updateMatrix()
      S.fp.setMatrixAt(i, S.dummy.matrix)
      S.tmpC.setScalar(0.5 * f)
      S.fp.setColorAt(i, S.tmpC)
    }
    S.fp.instanceMatrix.needsUpdate = true
    if (S.fp.instanceColor) S.fp.instanceColor.needsUpdate = true
  })

  return <primitive object={S.root} />
}
