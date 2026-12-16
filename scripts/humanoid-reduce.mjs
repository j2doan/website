export const HUMANOID_SCALE = 3.0
export const FEET_Y = -0.97
export const CROWN_Y = 1.36

function parseObj(source) {
  const lines = source.split(/\r?\n/)
  const verts = []
  const tris = []
  for (let li = 0; li < lines.length; li++) {
    const t = lines[li].trim()
    if (!t || t.startsWith('#')) continue
    const token = t.charAt(0)
    if (token === 'v') {
      const p = t.split(/\s+/)
      if (p[0] === 'v' && p.length >= 4) verts.push(+p[1], +p[2], +p[3])
    } else if (token === 'f') {
      const p = t.split(/\s+/)
      const idx = []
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
  let minX = Infinity, minY = Infinity, minZ = Infinity
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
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
  const scale = (CROWN_Y - FEET_Y) / (maxY - minY)
  const tx = -((minX + maxX) / 2) * scale
  const ty = CROWN_Y - maxY * scale
  const tz = -((minZ + maxZ) / 2) * scale
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = pos[i] * scale + tx
    pos[i + 1] = pos[i + 1] * scale + ty
    pos[i + 2] = pos[i + 2] * scale + tz
  }
  return { pos, triCount }
}

export function reduceHumanoid(objText) {
  const body = parseObj(objText)
  const vertices = []
  const vertexMap = new Map()
  const edges = new Map()

  const getVertex = (index) => {
    const x = body.pos[index * 3] * HUMANOID_SCALE
    const y = body.pos[index * 3 + 1] * HUMANOID_SCALE
    const z = body.pos[index * 3 + 2] * HUMANOID_SCALE
    const cellSize = 0.14
    const key = `${Math.round(x / cellSize)},${Math.round(y / cellSize)},${Math.round(z / cellSize)}`
    const existing = vertexMap.get(key)
    if (existing !== undefined) return existing
    const vertex = vertices.length
    vertices.push({ x, y, z })
    vertexMap.set(key, vertex)
    return vertex
  }
  const addEdge = (a, b) => {
    if (a === b) return
    const key = a < b ? `${a}|${b}` : `${b}|${a}`
    if (!edges.has(key)) edges.set(key, a < b ? [a, b] : [b, a])
  }
  const addTriangle = (start) => {
    const a = getVertex(start)
    const b = getVertex(start + 1)
    const c = getVertex(start + 2)
    if (a === b || b === c || c === a) return
    addEdge(a, b)
    addEdge(b, c)
    addEdge(c, a)
  }
  for (let i = 0; i < body.triCount; i++) addTriangle(i * 3)

  const nearGroinProtrusion = (p) => Math.abs(p.x) < 0.13 && p.y > -0.18 && p.y < 0.2 && p.z > 0.28
  const remap = new Map()
  const outVerts = []
  const outEdges = []
  const use = (i) => {
    let r = remap.get(i)
    if (r === undefined) {
      r = remap.size
      remap.set(i, r)
      const v = vertices[i]
      outVerts.push(v.x, v.y, v.z)
    }
    return r
  }
  for (const [ai, bi] of edges.values()) {
    if (nearGroinProtrusion(vertices[ai]) || nearGroinProtrusion(vertices[bi])) continue
    outEdges.push(use(ai), use(bi))
  }
  return { verts: Float32Array.from(outVerts), edges: Uint16Array.from(outEdges) }
}

export function encode({ verts, edges }) {
  const V = verts.length / 3
  const E = edges.length / 2
  const buf = new ArrayBuffer(8 + V * 12 + E * 4)
  new Uint32Array(buf, 0, 2).set([V, E])
  new Float32Array(buf, 8, V * 3).set(verts)
  new Uint16Array(buf, 8 + V * 12, E * 2).set(edges)
  return Buffer.from(buf)
}
