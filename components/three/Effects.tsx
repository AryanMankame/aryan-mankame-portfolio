"use client";

import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useMemo } from "react";
import { fx } from "@/lib/three/fx";
import { CinemaEffect } from "./CinemaEffect";

/**
 * Post stack (lazy-loaded, high-quality devices only):
 *   cinema lens (zoom blur + CA at cuts, vignette) → bloom (tight, restrained) → ACES tone mapping
 */
export default function Effects({ multisampling = 4 }: { multisampling?: number }) {
  const cinema = useMemo(() => new CinemaEffect(), []);
  useFrame(() => {
    cinema.uniforms.get("uBlur")!.value = fx.blur * 0.85;
    cinema.uniforms.get("uCA")!.value = fx.blur * 0.9;
    cinema.uniforms.get("uVig")!.value = 0.28 + fx.bars * 0.25;
  });
  return (
    <EffectComposer multisampling={multisampling}>
      <primitive object={cinema} dispose={null} />
      <Bloom mipmapBlur resolutionScale={0.5} levels={6} luminanceThreshold={1.12} luminanceSmoothing={0.15} intensity={0.62} radius={0.55} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
