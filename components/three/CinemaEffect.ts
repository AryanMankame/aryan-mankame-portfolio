import { Effect, EffectAttribute } from "postprocessing";
import { Uniform } from "three";

/**
 * Cut transition lens effect: radial zoom blur + chromatic aberration that spike at the
 * hard cut, plus a constant soft vignette. Strengths are driven from `fx` each frame and
 * are exactly 0 while the camera holds on a chapter, so resting frames stay razor sharp.
 */
const fragment = /* glsl */ `
uniform float uBlur;
uniform float uCA;
uniform float uVig;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 dir = uv - vec2(0.58, 0.5);
  vec3 col = inputColor.rgb;
  if (uBlur > 0.002) {
    vec3 acc = vec3(0.0);
    float wsum = 0.0;
    for (int k = 0; k < 12; k++) {
      float s = float(k) / 11.0;
      float w = 1.0 - s * 0.65;
      acc += texture2D(inputBuffer, uv - dir * s * uBlur * 0.16).rgb * w;
      wsum += w;
    }
    col = mix(col, acc / wsum, clamp(uBlur * 1.4, 0.0, 1.0));
  }
  if (uCA > 0.002) {
    vec2 o = dir * uCA * 0.014;
    col.r = mix(col.r, texture2D(inputBuffer, uv + o).r, clamp(uCA, 0.0, 1.0));
    col.b = mix(col.b, texture2D(inputBuffer, uv - o).b, clamp(uCA, 0.0, 1.0));
  }
  float v = smoothstep(1.05, 0.35, length(dir * vec2(1.0, 0.85)));
  col *= mix(1.0, v, uVig);
  outputColor = vec4(col, inputColor.a);
}
`;

export class CinemaEffect extends Effect {
  constructor() {
    super("CinemaEffect", fragment, {
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([
        ["uBlur", new Uniform(0)],
        ["uCA", new Uniform(0)],
        ["uVig", new Uniform(0.3)],
      ]),
    });
  }
}
