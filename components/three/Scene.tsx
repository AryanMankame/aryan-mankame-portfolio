"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { lazy, Suspense, useEffect, useState } from "react";
import { PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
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

const Effects = lazy(() => import("./Effects"));

/** Fires once every model behind the Suspense boundary has loaded and mounted. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

/** `?debug` exposes per-frame renderer totals (all passes, incl. bloom) on window.__scene. */
function Stats() {
  const gl = useThree((s) => s.gl);
  const on = typeof window !== "undefined" && window.location.search.includes("debug");
  useEffect(() => {
    if (on) gl.info.autoReset = false;
  }, [gl, on]);
  useFrame(() => {
    if (!on) return;
    const { calls, triangles, lines } = gl.info.render;
    (window as unknown as { __scene: unknown }).__scene = { calls, triangles, lines, city: cityStats };
    gl.info.reset();
  }, -1);
  return null;
}

/** Soft studio reflections for glass + metal (generated on the GPU, no HDRI download). */
function Environment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pm = new PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.32;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
}

export default function Scene({ reduced, onReady }: { reduced: boolean; onReady: () => void }) {
  env.reduced = reduced;
  const [hi, setHi] = useState(() => window.innerWidth >= 768 && (navigator.hardwareConcurrency ?? 8) >= 4);
  // Render at the display's real pixel density (Retina = 2) — upscaling was the main source of blur.
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, hi ? 2 : 1.5));
  env.quality = hi ? "high" : "low";

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 45, near: 0.1, far: 1400, position: CHAPTERS[0].cam }}
      style={{ touchAction: "pan-y" }}
    >
      {/* Adaptive quality: climb to DPR 2 on strong GPUs, drop DPR + bloom on weak ones */}
      <PerformanceMonitor
        onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))}
        onDecline={() => {
          setDpr((d) => Math.max(1.25, d - 0.25));
          setHi(false);
        }}
        onFallback={() => {
          setDpr(1);
          setHi(false);
        }}
        flipflops={3}
      />
      <fog attach="fog" args={[FOG_COLOR, 140, 640]} />
      <Environment />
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
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </Canvas>
  );
}
