"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useState } from "react";
import { CameraRig } from "./CameraRig";
import { CHAPTERS } from "./chapters";
import { Greybox } from "./Greybox";

const BG = "#0e1628";

export default function Scene({ reduced, onReady }: { reduced: boolean; onReady: () => void }) {
  // Adaptive quality: start conservative, climb on strong devices, drop on weak ones.
  const [dpr, setDpr] = useState(1.25);

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 45, near: 0.1, far: 700, position: CHAPTERS[0].cam }}
      onCreated={() => requestAnimationFrame(onReady)}
    >
      <PerformanceMonitor
        onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))}
        onDecline={() => setDpr(1)}
        onFallback={() => setDpr(0.85)}
        flipflops={3}
      />
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 70, 430]} />
      <hemisphereLight args={["#a3b3ec", "#1a1f35", 1.25]} />
      {/* warm low "dusk" key from front-left (lights the faces the camera sees) + cool rim from behind */}
      <directionalLight position={[-90, 70, 160]} intensity={1.9} color="#ffb48a" />
      <directionalLight position={[120, 50, -120]} intensity={0.7} color="#7c8cff" />
      <Greybox />
      <CameraRig reduced={reduced} />
    </Canvas>
  );
}
