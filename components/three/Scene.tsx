"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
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

/**
 * Fires once every model behind the Suspense boundary has loaded and mounted — after compiling
 * every shader in the scene up front, so no material compiles mid-scroll (that was a 1 s freeze).
 */
function Ready({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let cancelled = false;
    const done = () => !cancelled && requestAnimationFrame(() => requestAnimationFrame(onReady));
    // compileAsync uses KHR_parallel_shader_compile when available; fall back to sync compile
    const p = (gl as unknown as { compileAsync?: (s: unknown, c: unknown) => Promise<unknown> }).compileAsync;
    if (p) p.call(gl, scene, camera).then(done, done);
    else {
      gl.compile(scene, camera);
      done();
    }
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, onReady]);
  return null;
}

/**
 * `?debug`: per-frame renderer totals on window.__scene, plus a small on-screen readout
 * (pixel ratio · quality level · fps · triangles) so quality can be checked on any machine.
 */
function Stats({ level }: { level: number }) {
  const gl = useThree((s) => s.gl);
  const on = typeof window !== "undefined" && window.location.search.includes("debug");
  const acc = useMemo(() => ({ frames: 0, t: 0, fps: 0 }), []);
  useEffect(() => {
    if (!on) return;
    gl.info.autoReset = false;
    const el = document.createElement("div");
    el.id = "__dbg";
    el.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99;font:12px ui-monospace,monospace;color:#2dd4bf;background:rgba(5,8,16,.85);padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.1)";
    document.body.appendChild(el);
    return () => el.remove();
  }, [gl, on]);
  useFrame((_, dt) => {
    if (!on) return;
    const { calls, triangles, lines } = gl.info.render;
    acc.frames++;
    acc.t += dt;
    if (acc.t > 0.5) {
      acc.fps = Math.round(acc.frames / acc.t);
      acc.frames = 0;
      acc.t = 0;
    }
    const dpr = gl.getPixelRatio();
    (window as unknown as { __scene: unknown }).__scene = { calls, triangles, lines, dpr, level, fps: acc.fps, city: cityStats };
    const el = document.getElementById("__dbg");
    if (el) el.textContent = `dpr ${dpr.toFixed(2)} · level ${level} · ${acc.fps} fps · ${Math.round(triangles / 1000)}k tris · ${calls} calls`;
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

/**
 * Quality ladder (adaptive, but never trigger-happy):
 *   0 (opt-in ?q=0): native DPR + bloom/lens   1 default: native DPR   2: DPR ≤ 1.5   3: DPR ≤ 1.25
 * The monitor only starts after a warm-up (shader compile + texture upload make the first
 * seconds slow on every machine), and it sheds bloom before it ever touches resolution.
 */
export default function Scene({ reduced, onReady }: { reduced: boolean; onReady: () => void }) {
  env.reduced = reduced;
  // `?q=0..3` pins a quality level (used to profile each tier); otherwise pick by device.
  const forced = /[?&]q=(\d)/.exec(window.location.search);
  // Default tier 1: native DPR, no post-processing. Profiling on a MacBook showed the bloom/lens
  // pipeline doubled GPU frame time (21% dropped frames vs 6%), while 2× vs 1.5× DPR barely mattered.
  // Tier 0 (bloom + cut lens effects) stays available with ?q=0 for strong GPUs.
  const [level, setLevel] = useState(() => (forced ? +forced[1] : window.innerWidth >= 768 && (navigator.hardwareConcurrency ?? 8) >= 4 ? 1 : 2));
  const [watch, setWatch] = useState(false);
  const native = Math.min(window.devicePixelRatio || 1, 2);
  const dpr = level <= 1 ? native : level === 2 ? Math.min(native, 1.5) : Math.min(native, 1.25);
  env.quality = level <= 1 ? "high" : "low"; // read once, when the facade textures are first painted
  useEffect(() => {
    const id = window.setTimeout(() => setWatch(true), 7000);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <Canvas
      dpr={dpr}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 45, near: 0.1, far: 1400, position: CHAPTERS[0].cam }}
      style={{ touchAction: "pan-y" }}
    >
      {watch && !forced && (
        <PerformanceMonitor
          ms={500}
          iterations={8}
          threshold={0.8}
          bounds={(hz) => (hz > 90 ? [60, 100] : [50, 58])}
          flipflops={4}
          onDecline={() => setLevel((l) => Math.min(3, l + 1))}
          onIncline={() => setLevel((l) => Math.max(1, l - 1))}
          onFallback={() => setLevel(2)}
        />
      )}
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
      <Stats level={level} />

      {level === 0 && (
        <Suspense fallback={null}>
          {/* at 2× the pixels are already fine enough: skip 4× MSAA, the single biggest GPU cost */}
          <Effects multisampling={dpr >= 1.75 ? 0 : 4} />
        </Suspense>
      )}
    </Canvas>
  );
}
