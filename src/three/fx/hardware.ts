import * as THREE from 'three'

export const RING_R = 0.055
export const RING_TUBE = 0.0068
export const CLAW_S = 0.8

export function matcapTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const g = cv.getContext('2d')!
  const h = g.createLinearGradient(0, 0, 256, 0)
  for (const [o, c] of [[0, '#707070'], [0.18, '#ffffff'], [0.36, '#b8b8b8'], [0.56, '#f0f0f0'], [0.8, '#9a9a9a'], [1, '#505050']] as const) h.addColorStop(o, c)
  g.fillStyle = h
  g.fillRect(0, 0, 256, 256)
  const v = g.createLinearGradient(0, 0, 0, 256)
  v.addColorStop(0, 'rgba(255,255,255,0.2)')
  v.addColorStop(0.5, 'rgba(0,0,0,0)')
  v.addColorStop(1, 'rgba(0,0,0,0.35)')
  g.fillStyle = v
  g.fillRect(0, 0, 256, 256)
  const rim = g.createRadialGradient(128, 128, 80, 128, 128, 128)
  rim.addColorStop(0, 'rgba(0,0,0,0)')
  rim.addColorStop(1, 'rgba(0,0,0,0.45)')
  g.fillStyle = rim
  g.fillRect(0, 0, 256, 256)
  const hl = g.createRadialGradient(88, 80, 1, 88, 80, 40)
  hl.addColorStop(0, 'rgba(255,255,255,1)')
  hl.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = hl
  g.fillRect(0, 0, 256, 256)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function bulge(g: THREE.BufferGeometry, halfW: number): THREE.BufferGeometry {
  const p = g.attributes.position, n = g.attributes.normal
  for (let i = 0; i < n.count; i++) {
    if (Math.abs(n.getZ(i)) < 0.6) continue
    const k = Math.max(-1.3, Math.min(1.3, (p.getX(i) / halfW) * 1.7))
    const v = new THREE.Vector3(k, 0, Math.sign(n.getZ(i))).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

const px = (x: number) => (x - 1) * 0.0027
const py = (y: number) => -0.082 - (y - 71) * 0.003

function bodyGeometry(bend: boolean): THREE.BufferGeometry {
  const s = new THREE.Shape()
  const P = (x: number, y: number) => [px(x), py(y)] as const
  s.moveTo(...P(-4.5, 71))
  s.bezierCurveTo(...P(-6, 80), ...P(-11, 86), ...P(-14, 98))
  s.bezierCurveTo(...P(-17, 112), ...P(-13, 130), ...P(-3, 136))
  s.bezierCurveTo(...P(6, 140), ...P(15, 133), ...P(16, 118))
  s.bezierCurveTo(...P(17, 104), ...P(12, 92), ...P(8, 82))
  s.bezierCurveTo(...P(6.5, 78), ...P(5.5, 74), ...P(4.5, 71))
  const h = new THREE.Path()
  h.moveTo(...P(-3, 90))
  h.bezierCurveTo(...P(-6.5, 100), ...P(-8, 112), ...P(-5, 120))
  h.bezierCurveTo(...P(-2.5, 126), ...P(4, 126), ...P(6.5, 119))
  h.bezierCurveTo(...P(9, 111), ...P(7, 100), ...P(3.5, 91))
  h.bezierCurveTo(...P(2, 87), ...P(-1.5, 86), ...P(-3, 90))
  s.holes.push(h)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.0055, bevelSegments: 4, curveSegments: 28 })
  g.translate(0, 0, -0.007)
  if (bend) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = Math.min(1, Math.max(0, (-0.13 - y) / 0.07)), w = t * t * (3 - 2 * t)
      p.setZ(i, p.getZ(i) + 0.04 * w * Math.max(-1, Math.min(1, p.getX(i) / 0.02)))
    }
  }
  return bulge(g, 0.06)
}

function gateGeometry(): THREE.BufferGeometry {
  const pts = [[9.6, 83.5], [9.4, 91], [8.4, 99], [7.6, 108]].map(([x, y]) => new THREE.Vector3(px(x), py(y), 0.0165))
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0048, 10, false)
}

function eyeHalves(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const cx = 0, cy = -0.016, rx = 0.018, ry = 0.028
  const half = (a0: number, a1: number) => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 18; i++) {
      const a = a0 + ((a1 - a0) * i) / 18
      pts.push(new THREE.Vector3(cx + rx * Math.cos(a), cy + ry * Math.sin(a), 0))
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0055, 10, false)
  }
  return [half(Math.PI / 2, (3 * Math.PI) / 2), half(-Math.PI / 2, Math.PI / 2)]
}

function barrelGeometry(): THREE.BufferGeometry {
  const pts = [[0.001, -0.040], [0.0135, -0.041], [0.0145, -0.044], [0.0125, -0.047], [0.0112, -0.052], [0.0128, -0.055], [0.0112, -0.058], [0.0125, -0.061], [0.0095, -0.066], [0.0075, -0.074], [0.001, -0.076]].map(([x, y]) => new THREE.Vector2(x, y))
  return new THREE.LatheGeometry(pts, 24)
}

export type ClawParts = { group: THREE.Group; eyeL: THREE.Mesh; eyeR: THREE.Mesh; rest: THREE.Mesh[] }

// eyeL must draw above the ring, eyeR below it.
export function buildClaw(mat: THREE.Material, bend = false): ClawParts {
  const group = new THREE.Group()
  group.scale.setScalar(CLAW_S)
  const [l, r] = eyeHalves()
  const eyeL = new THREE.Mesh(l, mat)
  const eyeR = new THREE.Mesh(r, mat)
  const rest: THREE.Mesh[] = []
  const add = (m: THREE.Mesh) => { rest.push(m); group.add(m) }
  add(new THREE.Mesh(barrelGeometry(), mat))
  add(new THREE.Mesh(bodyGeometry(bend), mat))
  add(new THREE.Mesh(gateGeometry(), mat))
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 16, 12), mat)
  rivet.position.set(px(10), py(82), 0.0165)
  add(rivet)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 12, 10), mat)
  cap.position.set(px(7.6), py(108), 0.0165)
  add(cap)
  const a = (-26 * Math.PI) / 180
  const tab = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.034, 4, 12), mat)
  tab.position.set(px(10) + Math.cos(a) * 0.021, py(82) + Math.sin(a) * 0.021, 0.0165)
  tab.rotation.z = a - Math.PI / 2
  add(tab)
  group.add(eyeL, eyeR)
  return { group, eyeL, eyeR, rest }
}

export function ringGeometry(): THREE.BufferGeometry {
  return new THREE.TorusGeometry(RING_R, RING_TUBE, 14, 56)
}
