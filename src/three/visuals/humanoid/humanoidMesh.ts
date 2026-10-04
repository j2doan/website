import malebodyObj from '../../../assets/malebody.obj?raw'
import * as THREE from 'three'

const HUMANOID_SCALE = 3.0

// Parse the reference OBJ, normalize it to the established stage framing, and
// expose its triangles for the active low-poly wireframe renderer.
const FEET_Y = -0.97
const CROWN_Y = 1.36

interface ParsedBody {
  pos: Float32Array
  nrm: Float32Array
  triCount: number
}

let cachedBody: ParsedBody | null = null

function parseObj(source: string): ParsedBody {
  const lines = source.split(/\r?\n/)
  const verts: number[] = []
  const tris: number[] = []

  for (let li = 0; li < lines.length; li++) {
    const t = lines[li].trim()
    if (!t || t.startsWith('#')) continue
    const token = t.charAt(0)
    if (token === 'v') {
      const p = t.split(/\s+/)
      if (p[0] === 'v' && p.length >= 4) verts.push(+p[1], +p[2], +p[3])
    } else if (token === 'f') {
      const p = t.split(/\s+/)
      const idx: number[] = []
      for (let i = 1; i < p.length; i++) {
        const a = Math.abs(parseInt(p[i], 10)) - 1
        if (a >= 0 && a * 3 + 2 < verts.length) idx.push(a)
      }
      if (idx.length === 3) tris.push(idx[0], idx[1], idx[2])
      else if (idx.length === 4) tris.push(idx[0], idx[1], idx[2], idx[0], idx[2], idx[3])
    }
  }

  const triCount = tris.length / 3
  const pos = new Float32Array(tris.length * 3)

  let minX = Infinity
  let minY = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let maxZ = -Infinity

  for (let i = 0; i < tris.length; i++) {
    const x = verts[tris[i] * 3]
    const y = verts[tris[i] * 3 + 1]
    const z = verts[tris[i] * 3 + 2]
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (z < minZ) minZ = z
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
    if (z > maxZ) maxZ = z
    pos[i * 3] = x
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = z
  }

  // Normalize so the feet sit at FEET_Y, the crown at CROWN_Y, x/z centered.
  const scale = (CROWN_Y - FEET_Y) / (maxY - minY)
  const tx = -((minX + maxX) / 2) * scale
  const ty = CROWN_Y - maxY * scale
  const tz = -((minZ + maxZ) / 2) * scale
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = pos[i] * scale + tx
    pos[i + 1] = pos[i + 1] * scale + ty
    pos[i + 2] = pos[i + 2] * scale + tz
  }

  // Outward-corrected per-vertex face normals: any face normal pointing back
  // toward the mesh centroid is flipped so shell/interior offsets always push
  // out of / into the body regardless of winding.
  const nrm = new Float32Array(tris.length * 3)
  const vertexCount = pos.length / 3
  let cx = 0
  let cy = 0
  let cz = 0
  for (let i = 0; i < pos.length; i += 3) {
    cx += pos[i]
    cy += pos[i + 1]
    cz += pos[i + 2]
  }
  cx /= vertexCount
  cy /= vertexCount
  cz /= vertexCount

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 9
    const i1 = i0 + 3
    const i2 = i0 + 6
    const abx = pos[i1] - pos[i0]
    const aby = pos[i1 + 1] - pos[i0 + 1]
    const abz = pos[i1 + 2] - pos[i0 + 2]
    const acx = pos[i2] - pos[i0]
    const acy = pos[i2 + 1] - pos[i0 + 1]
    const acz = pos[i2 + 2] - pos[i0 + 2]
    let nx = aby * acz - abz * acy
    let ny = abz * acx - abx * acz
    let nz = abx * acy - aby * acx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len
    if (nx * (pos[i0] - cx) + ny * (pos[i0 + 1] - cy) + nz * (pos[i0 + 2] - cz) < 0) {
      nx = -nx
      ny = -ny
      nz = -nz
    }
    for (let k = 0; k < 3; k++) {
      nrm[(t * 3 + k) * 3] = nx
      nrm[(t * 3 + k) * 3 + 1] = ny
      nrm[(t * 3 + k) * 3 + 2] = nz
    }
  }

  return { pos, nrm, triCount }
}

function getBody(): ParsedBody {
  if (!cachedBody) cachedBody = parseObj(malebodyObj)
  return cachedBody
}

/** Build a lightweight triangle-grid representation for the active hero. */
export function buildHumanoidGridGeometry(): THREE.BufferGeometry {
  const body = getBody()
  const vertices: THREE.Vector3[] = []
  const vertexMap = new Map<string, number>()
  const edges = new Map<string, [number, number]>()

  const getVertex = (index: number) => {
    const x = body.pos[index * 3] * HUMANOID_SCALE
    const y = body.pos[index * 3 + 1] * HUMANOID_SCALE
    const z = body.pos[index * 3 + 2] * HUMANOID_SCALE
    const cellSize = 0.14
    const key = `${Math.round(x / cellSize)},${Math.round(y / cellSize)},${Math.round(z / cellSize)}`
    const existing = vertexMap.get(key)
    if (existing !== undefined) return existing
    const vertex = vertices.length
    vertices.push(new THREE.Vector3(x, y, z))
    vertexMap.set(key, vertex)
    return vertex
  }

  const addEdge = (a: number, b: number) => {
    if (a === b) return
    const key = a < b ? `${a}|${b}` : `${b}|${a}`
    if (!edges.has(key)) edges.set(key, a < b ? [a, b] : [b, a])
  }

  const addTriangle = (start: number) => {
    const a = getVertex(start)
    const b = getVertex(start + 1)
    const c = getVertex(start + 2)
    if (a === b || b === c || c === a) return
    addEdge(a, b)
    addEdge(b, c)
    addEdge(c, a)
  }

  // Quantizing vertices removes small facial and torso features while shared
  // quantized indices keep every remaining line connected to its neighbors.
  for (let i = 0; i < body.triCount; i++) addTriangle(i * 3)

  const lineVertices: number[] = []
  const reveals: number[] = []
  const minY = FEET_Y * HUMANOID_SCALE
  const maxY = CROWN_Y * HUMANOID_SCALE
  for (const [aIndex, bIndex] of edges.values()) {
    const a = vertices[aIndex]
    const b = vertices[bIndex]
    // Remove only the narrow central protrusion, not the pelvis or its nearby
    // structure. The surrounding groin mesh remains part of the silhouette.
    const nearGroinProtrusion = (point: THREE.Vector3) =>
      Math.abs(point.x) < 0.13 && point.y > -0.18 && point.y < 0.2 && point.z > 0.28
    if (nearGroinProtrusion(a) || nearGroinProtrusion(b)) continue
    lineVertices.push(a.x, a.y, a.z, b.x, b.y, b.z)
    const revealA = Math.min(1, Math.max(0, (a.y - minY) / (maxY - minY)))
    const revealB = Math.min(1, Math.max(0, (b.y - minY) / (maxY - minY)))
    reveals.push(Math.min(revealA, revealB), Math.min(revealA, revealB))
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(lineVertices, 3))
  geometry.setAttribute('aReveal', new THREE.Float32BufferAttribute(reveals, 1))
  geometry.computeBoundingSphere()
  return geometry
}
