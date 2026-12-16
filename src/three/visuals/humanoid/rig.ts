import * as THREE from 'three'
import { JOINT_NAMES, type JointName } from '../../../config/poses'

type V3 = [number, number, number]
const NJ = JOINT_NAMES.length
const jid = Object.fromEntries(JOINT_NAMES.map((n, i) => [n, i])) as Record<JointName, number>
const LIM = { yaw: (70 * Math.PI) / 180, up: (40 * Math.PI) / 180, down: (35 * Math.PI) / 180 }
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const ss = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const segD = (p: V3, a: V3, b: V3) => {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]
  const L = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2]
  const t = L ? clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / L, 0, 1) : 0
  return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t)
}

interface Bone { j: number; a: V3; b: V3; sig: number; side: number; kind?: string }

export interface Rig {
  skinI: Float32Array
  skinW: Float32Array
  uJ: THREE.Matrix4[]
  update(rot: Float32Array, yaw: number, target: THREE.Vector3 | null, lookW: number, k: number): void
}

export function createRig(verts: Float32Array): Rig {
  const n = verts.length / 3
  const U: V3[] = []
  let minY = 1e9, maxY = -1e9, maxX = 0
  for (let i = 0; i < n; i++) {
    const u: V3 = [verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]]
    U.push(u)
    minY = Math.min(minY, u[1]); maxY = Math.max(maxY, u[1]); maxX = Math.max(maxX, Math.abs(u[0]))
  }
  const H = maxY - minY
  const fy = (f: number) => minY + f * H
  const centroid = (pred: (u: V3) => boolean): V3 => {
    let c = 0
    const s: V3 = [0, 0, 0]
    for (const u of U) if (pred(u)) { c++; s[0] += u[0]; s[1] += u[1]; s[2] += u[2] }
    return c ? [s[0] / c, s[1] / c, s[2] / c] : [0, 0, 0]
  }

  const torsoZ = centroid((u) => Math.abs(u[0]) < 0.5 && u[1] > fy(0.5) && u[1] < fy(0.8))[2]
  const armBand = (x0: number, x1: number) => centroid((u) => u[0] > x0 && u[0] < x1 && u[1] > fy(0.5))
  const legBand = (y0: number, y1: number) => centroid((u) => u[0] > 0.02 && u[1] > fy(y0) && u[1] < fy(y1))
  const shX = 0.95, tipX = maxX
  const sh: V3 = [0.88, fy(0.8), torsoZ]
  const cl: V3 = [0.3, fy(0.82), torsoZ]
  const el = armBand(shX + 0.42 * (tipX - shX) - 0.1, shX + 0.42 * (tipX - shX) + 0.1)
  const wr = armBand(shX + 0.76 * (tipX - shX) - 0.1, shX + 0.76 * (tipX - shX) + 0.1)
  const tp = armBand(tipX - 0.15, tipX + 0.1)
  const hp: V3 = [0.4, fy(0.452), torsoZ]
  const kn = legBand(0.2, 0.235)
  const an = legBand(0.04, 0.06)
  an[1] = fy(0.052)
  let toeZ = -1e9
  for (const u of U) if (u[1] < fy(0.03)) toeZ = Math.max(toeZ, u[2])
  const toe: V3 = [an[0], minY + 0.02, toeZ - 0.08]
  const mir = (p: V3): V3 => [-p[0], p[1], p[2]]
  const cen = (y: number, f = 0): V3 => [0, fy(y), torsoZ + f]
  const J: Record<JointName, [JointName | null, V3]> = {
    pelvis: [null, cen(0.452)], spine: ['pelvis', cen(0.544)], chest: ['spine', cen(0.673)],
    neck: ['chest', cen(0.845, -0.02)], head: ['neck', cen(0.874, -0.02)],
    clavL: ['chest', cl], clavR: ['chest', mir(cl)],
    shoulderL: ['clavL', sh], elbowL: ['shoulderL', el], wristL: ['elbowL', wr],
    shoulderR: ['clavR', mir(sh)], elbowR: ['shoulderR', mir(el)], wristR: ['elbowR', mir(wr)],
    hipL: ['pelvis', hp], kneeL: ['hipL', kn], ankleL: ['kneeL', an],
    hipR: ['pelvis', mir(hp)], kneeR: ['hipR', mir(kn)], ankleR: ['kneeR', mir(an)],
  }
  const bone = (j: JointName, a: V3, b: V3, sig: number, side: number, kind?: string): Bone => ({ j: jid[j], a, b, sig, side, kind })
  const B: Bone[] = [
    bone('pelvis', cen(0.43), cen(0.5), 0.62, 0), bone('spine', cen(0.544), cen(0.62), 0.6, 0), bone('chest', cen(0.673), cen(0.8), 0.75, 0),
    bone('neck', cen(0.83, -0.02), cen(0.86, -0.02), 0.27, 0), bone('head', cen(0.89, -0.02), cen(0.97, -0.02), 0.6, 0),
    bone('clavL', cl, sh, 0.45, 1, 'clav'), bone('clavR', mir(cl), mir(sh), 0.45, -1, 'clav'),
    bone('shoulderL', sh, el, 0.5, 1, 'arm'), bone('elbowL', el, wr, 0.42, 1, 'arm'), bone('wristL', wr, tp, 0.38, 1, 'arm'),
    bone('shoulderR', mir(sh), mir(el), 0.5, -1, 'arm'), bone('elbowR', mir(el), mir(wr), 0.42, -1, 'arm'), bone('wristR', mir(wr), mir(tp), 0.38, -1, 'arm'),
    bone('hipL', hp, kn, 0.5, 1, 'leg'), bone('kneeL', kn, an, 0.42, 1, 'leg'), bone('ankleL', an, toe, 0.42, 1, 'leg'),
    bone('hipR', mir(hp), mir(kn), 0.5, -1, 'leg'), bone('kneeR', mir(kn), mir(an), 0.42, -1, 'leg'), bone('ankleR', mir(an), mir(toe), 0.42, -1, 'leg'),
  ]

  const skinI = new Float32Array(n * 4)
  const skinW = new Float32Array(n * 4)
  U.forEach((u, vi) => {
    const sc: [number, number][] = []
    B.forEach((b, bi) => {
      let m = 1
      if (b.side) m *= ss(-0.18, 0.12, u[0] * b.side)
      const ax = Math.abs(u[0])
      if (b.kind === 'arm') m *= ss(0.52, 0.95, ax) * Math.max(ss(0.78, 1.12, ax), ss(1.7, 2.45, u[1]))
      if (b.kind === 'clav') m *= ss(0.05, 0.3, ax) * ss(1.9, 2.4, u[1])
      if (b.kind === 'leg') m *= ss(fy(0.5), fy(0.42), u[1])
      const q = segD(u, b.a, b.b) / b.sig
      sc.push([bi, m / Math.pow(q * q + 0.03, 3)])
    })
    sc.sort((x, y) => y[1] - x[1])
    const top = sc.slice(0, 4)
    const sum = top.reduce((s, v) => s + v[1], 0) || 1
    top.forEach((v, k) => { skinI[vi * 4 + k] = B[v[0]].j; skinW[vi * 4 + k] = v[1] / sum })
  })

  const parent = new Int8Array(NJ)
  const off = new Float32Array(NJ * 3)
  const pv = new Float32Array(NJ * 3)
  const isWorld = new Uint8Array(NJ)
  JOINT_NAMES.forEach((name, i) => {
    const [par, p] = J[name]
    const pp = par ? J[par][1] : ([0, 0, 0] as V3)
    parent[i] = par ? jid[par] : -1
    for (let k = 0; k < 3; k++) { off[i * 3 + k] = p[k] - pp[k]; pv[i * 3 + k] = p[k] }
    isWorld[i] = /^(shoulder|elbow|wrist|hip|knee|ankle)/.test(name) ? 1 : 0
  })
  const W = JOINT_NAMES.map(() => new THREE.Matrix4())
  const uJ = JOINT_NAMES.map(() => new THREE.Matrix4())
  const G = new THREE.Matrix4(), Tm = new THREE.Matrix4(), Rm = new THREE.Matrix4(), Rg = new THREE.Matrix4()
  const lrN = new THREE.Matrix4(), lrH = new THREE.Matrix4()
  const eu = new THREE.Euler(), euLook = new THREE.Euler(0, 0, 0, 'YXZ')
  const pos = new THREE.Vector3(), dl = new THREE.Vector3()
  const rot2 = new Float32Array(NJ * 3 + 3)
  const look = { yaw: 0, pitch: 0 }
  const [iChest, iNeck, iHead, iClavL, iClavR, iShL, iShR] =
    (['chest', 'neck', 'head', 'clavL', 'clavR', 'shoulderL', 'shoulderR'] as JointName[]).map((k) => jid[k])

  function fk(rot: Float32Array, yaw: number, useLook: boolean) {
    G.makeTranslation(0, 0, torsoZ).multiply(Rm.makeRotationY(yaw)).multiply(Tm.makeTranslation(0, 0, -torsoZ))
    for (let i = 0; i < NJ; i++) {
      const base = W[i]
      base.copy(parent[i] < 0 ? G : W[parent[i]]).multiply(Tm.makeTranslation(off[i * 3], off[i * 3 + 1], off[i * 3 + 2]))
      Rm.makeRotationFromEuler(eu.set(rot[i * 3], rot[i * 3 + 1], rot[i * 3 + 2]))
      if (isWorld[i]) {
        pos.setFromMatrixPosition(base)
        Rg.extractRotation(base)
        base.makeTranslation(pos.x, pos.y, pos.z).multiply(Rm).multiply(Rg)
      } else {
        if (useLook && i === iNeck) base.multiply(lrN)
        else if (useLook && i === iHead) base.multiply(lrH)
        base.multiply(Rm)
      }
    }
  }

  function update(rot: Float32Array, yaw: number, target: THREE.Vector3 | null, lookW: number, k: number) {
    rot2.set(rot)
    rot2[iClavL * 3 + 1] += clamp(0.25 * rot[iShL * 3 + 1], -0.3, 0.3)
    rot2[iClavL * 3 + 2] += clamp(0.3 * rot[iShL * 3 + 2], -0.12, 0.5)
    rot2[iClavR * 3 + 1] += clamp(0.25 * rot[iShR * 3 + 1], -0.3, 0.3)
    rot2[iClavR * 3 + 2] -= clamp(-0.3 * rot[iShR * 3 + 2], -0.12, 0.5)
    let ty = 0, tpch = 0
    if (target) {
      fk(rot2, yaw, false)
      pos.setFromMatrixPosition(W[iNeck])
      Rg.extractRotation(W[iChest]).invert()
      dl.copy(target).sub(pos).applyMatrix4(Rg)
      ty = clamp(Math.atan2(dl.x, dl.z), -LIM.yaw, LIM.yaw) * lookW
      tpch = clamp(Math.atan2(dl.y, Math.hypot(dl.x, dl.z)), -LIM.down, LIM.up) * lookW
    }
    const dy = Math.atan2(Math.sin(ty - look.yaw), Math.cos(ty - look.yaw))
    look.yaw += dy * k
    look.pitch += (tpch - look.pitch) * k
    lrN.makeRotationFromEuler(euLook.set(-look.pitch * 0.4, look.yaw * 0.4, 0))
    lrH.makeRotationFromEuler(euLook.set(-look.pitch * 0.6, look.yaw * 0.6, 0))
    fk(rot2, yaw, true)
    for (let i = 0; i < NJ; i++) uJ[i].copy(W[i]).multiply(Tm.makeTranslation(-pv[i * 3], -pv[i * 3 + 1], -pv[i * 3 + 2]))
  }

  return { skinI, skinW, uJ, update }
}

export const humanoidLive: { rig: Rig | null; uniforms: Record<string, THREE.IUniform> | null } = { rig: null, uniforms: null }
