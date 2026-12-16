import * as THREE from 'three'
import { HUMANOID_EDGES_B64 } from '../../../assets/humanoidEdges'

const HUMANOID_SCALE = 3.0
const FEET_Y = -0.97
const CROWN_Y = 1.36

function decode() {
  const bin = atob(HUMANOID_EDGES_B64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const [vCount, eCount] = new Uint32Array(bytes.buffer, 0, 2)
  const verts = new Float32Array(bytes.buffer, 8, vCount * 3)
  const edges = new Uint16Array(bytes.buffer, 8 + vCount * 12, eCount * 2)
  return { verts, edges, eCount }
}

export const humanoidRestVerts = (): Float32Array => decode().verts

export function buildHumanoidGridGeometry(skin?: { skinI: Float32Array; skinW: Float32Array }): THREE.BufferGeometry {
  const { verts, edges, eCount } = decode()

  const position = new Float32Array(eCount * 6)
  const reveal = new Float32Array(eCount * 2)
  const skI = skin && new Float32Array(eCount * 8)
  const skW = skin && new Float32Array(eCount * 8)
  const minY = FEET_Y * HUMANOID_SCALE
  const maxY = CROWN_Y * HUMANOID_SCALE
  for (let e = 0; e < eCount; e++) {
    const a = edges[e * 2] * 3
    const b = edges[e * 2 + 1] * 3
    position.set(verts.subarray(a, a + 3), e * 6)
    position.set(verts.subarray(b, b + 3), e * 6 + 3)
    const revealA = Math.min(1, Math.max(0, (verts[a + 1] - minY) / (maxY - minY)))
    const revealB = Math.min(1, Math.max(0, (verts[b + 1] - minY) / (maxY - minY)))
    reveal[e * 2] = reveal[e * 2 + 1] = Math.min(revealA, revealB)
    if (skin && skI && skW) {
      skI.set(skin.skinI.subarray(edges[e * 2] * 4, edges[e * 2] * 4 + 4), e * 8)
      skI.set(skin.skinI.subarray(edges[e * 2 + 1] * 4, edges[e * 2 + 1] * 4 + 4), e * 8 + 4)
      skW.set(skin.skinW.subarray(edges[e * 2] * 4, edges[e * 2] * 4 + 4), e * 8)
      skW.set(skin.skinW.subarray(edges[e * 2 + 1] * 4, edges[e * 2 + 1] * 4 + 4), e * 8 + 4)
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('aReveal', new THREE.BufferAttribute(reveal, 1))
  if (skI && skW) {
    geometry.setAttribute('aSkI', new THREE.BufferAttribute(skI, 4))
    geometry.setAttribute('aSkW', new THREE.BufferAttribute(skW, 4))
  }
  geometry.computeBoundingSphere()
  return geometry
}
