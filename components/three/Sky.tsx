"use client";

import { useMemo } from "react";
import { BackSide, ShaderMaterial } from "three";

/** Dusk gradient dome: navy zenith → violet horizon with a warm glow in the west. Unaffected by fog. */
export const FOG_COLOR = "#1a2042";

export function Sky() {
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {},
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            float h = vDir.y;
            vec3 zenith  = vec3(0.004, 0.007, 0.022);
            vec3 mid     = vec3(0.012, 0.016, 0.055);
            vec3 horizon = vec3(0.010, 0.014, 0.052);   // == fog colour (#1a2042) in linear space
            vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
            col = mix(col, zenith, smoothstep(0.18, 0.75, h));
            vec2 dirXZ = normalize(vDir.xz + 1e-5);
            float west = max(0.0, dot(dirXZ, normalize(vec2(-1.0, -0.35))));
            float band = 1.0 - smoothstep(-0.02, 0.22, h);
            col += vec3(0.55, 0.18, 0.12) * pow(west, 5.0) * band * 0.55;   // warm dusk glow
            col += vec3(0.10, 0.04, 0.22) * pow(west, 2.0) * band * 0.35;   // violet halo
            if (h < 0.0) col = horizon;
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  return (
    <mesh material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[900, 32, 16]} />
    </mesh>
  );
}
