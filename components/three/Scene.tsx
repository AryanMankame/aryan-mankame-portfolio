"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useState } from "react";
import { env } from "@/lib/three/env";
import { preloadModels } from "./assets";
import { CameraRig } from "./CameraRig";
import { CHAPTERS } from "./chapters";
import { City, cityStats } from "./City";
import { Districts } from "./Districts";
import { Drone } from "./Drone";
import { Logistics } from "./Logistics";
import { PacketFlow } from "./PacketFlow";
import { FOG_COLOR, Sky } from "./Sky";

preloadModels();

/** Fires once every model behind the Suspense boundary has loaded and mounted. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

/** `?debug` exposes renderer stats on window.__scene (used for the triangle budget check). */
function Stats() {
  const gl = useThree((s) => s.gl);
  const on = typeof window !== "undefined" && window.location.search.includes("debug");
  useFrame(() => {
    if (on) (window as unknown as { __scene: unknown }).__scene = { ...gl.info.render, calls: gl.info.render.calls, city: cityStats };
  });
  return null;
}

export default function Scene({ reduced, onReady }: { reduced: boolean; onReady: () => void }) {
  env.reduced = reduced;
  const [hi, setHi] = useState(() => window.innerWidth >= 768 && (navigator.hardwareConcurrency ?? 8) >= 4);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, hi ? 1.5 : 1));
  env.quality = hi ? "high" : "low";

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: !hi, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 45, near: 0.1, far: 1400, position: CHAPTERS[0].cam }}
      style={{ touchAction: "pan-y" }}
    >
      {/* Adaptive quality: climb to DPR 2 on strong GPUs, drop DPR + bloom on weak ones */}
      <PerformanceMonitor
        onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))}
        onDecline={() => {
          setDpr(1);
          setHi(false);
        }}
        onFallback={() => {
          setDpr(0.85);
          setHi(false);
        }}
        flipflops={3}
      />
      <fog attach="fog" args={[FOG_COLOR, 90, 520]} />
      <Sky />
      <hemisphereLight args={["#8496d6", "#151b33", 0.85]} />
      <directionalLight position={[-90, 70, 160]} intensity={1.55} color="#ffb48a" />
      <directionalLight position={[120, 50, -120]} intensity={0.8} color="#7c8cff" />

      <Suspense fallback={null}>
        <City />
        <Districts />
        <Logistics />
        <Drone />
        <Ready onReady={onReady} />
      </Suspense>
      <PacketFlow />
      <CameraRig reduced={reduced} />
      <Stats />

      {hi && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.2} intensity={0.75} radius={0.72} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
