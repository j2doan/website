import { Effect } from 'postprocessing'
import { Uniform } from 'three'

const frag = `
uniform float uTime;
uniform float uGrain;
uniform float uDim;
float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb * (1.0 - uDim);
  float n = hash(floor(uv * resolution) + uTime) - 0.5;
  c += n * uGrain;
  outputColor = vec4(c, inputColor.a);
}`

export class AmbienceEffect extends Effect {
  constructor() {
    super('AmbienceEffect', frag, {
      uniforms: new Map<string, Uniform>([
        ['uTime', new Uniform(0)],
        ['uGrain', new Uniform(0)],
        ['uDim', new Uniform(0)],
      ]),
    })
  }
  set(k: 'uTime' | 'uGrain' | 'uDim', v: number) {
    this.uniforms.get(k)!.value = v
  }
}
