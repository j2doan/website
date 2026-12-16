import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

const VERT = `varying vec2 vUv; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
const FRAG = `uniform sampler2D map; uniform float opacity; uniform vec3 avoid; varying vec2 vUv; varying vec3 vW;
void main(){ vec4 c = texture2D(map, vUv);
  float d = distance(vW.xz, avoid.xy);
  float m = smoothstep(avoid.z, avoid.z + 0.9, d);
  gl_FragColor = vec4(vec3(c.r), c.a * opacity * m); }`

export function FloorText({
  text,
  position = [0, 0.01, 0],
  size = 1,
  opacity = 0.9,
  rotation = 0,
  length,
  avoid = [0, 0, 1.1],
}: {
  text: string
  position?: [number, number, number]
  size?: number
  opacity?: number
  rotation?: number
  length?: number
  avoid?: [number, number, number]
}) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.NoColorSpace
    t.anisotropy = 8
    return t
  }, [])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { map: { value: tex }, opacity: { value: 1 }, avoid: { value: new THREE.Vector3() } },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
      }),
    [tex],
  )
  const aspect = useMemo(() => ({ v: 1 }), [])
  const mesh = useMemo(() => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat), [mat])

  useEffect(() => {
    let dead = false
    const draw = () => {
      if (dead) return
      const c = tex.image as HTMLCanvasElement
      const px = 192
      const ctx = c.getContext('2d')!
      ctx.font = `italic 900 ${px}px Montserrat, 'Arial Black', sans-serif`
      const w = Math.ceil(ctx.measureText(text).width + px * 0.3)
      c.width = Math.min(w, 8192)
      c.height = Math.ceil(px * 1.3)
      ctx.font = `italic 900 ${px}px Montserrat, 'Arial Black', sans-serif`
      ctx.fillStyle = '#fff'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, px * 0.15, c.height / 2)
      aspect.v = c.width / c.height
      if (length) {
        const tw = c.width - px * 0.3
        const wPlane = (length * c.width) / tw
        mesh.scale.set(wPlane, wPlane / aspect.v, 1)
      } else mesh.scale.set(size * 1.3 * aspect.v, size * 1.3, 1)
      tex.needsUpdate = true
    }
    void document.fonts.load('italic 900 48px Montserrat').then(draw, draw)
    draw()
    return () => {
      dead = true
    }
  }, [text, size, length, tex, mesh, aspect])

  useEffect(() => {
    mat.uniforms.opacity.value = opacity
    mat.uniforms.avoid.value.set(avoid[0], avoid[1], avoid[2])
  }, [mat, opacity, avoid])

  useEffect(() => {
    const p = document.createElement('p')
    p.className = 'sr-only'
    p.setAttribute('aria-hidden', 'false')
    p.textContent = text
    document.body.appendChild(p)
    return () => p.remove()
  }, [text])

  useEffect(() => () => { tex.dispose(); mat.dispose(); mesh.geometry.dispose() }, [tex, mat, mesh])

  return (
    <group position={position} rotation={[-Math.PI / 2, 0, rotation]} renderOrder={-5}>
      <primitive object={mesh} renderOrder={-5} />
    </group>
  )
}
