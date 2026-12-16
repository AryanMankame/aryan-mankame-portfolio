"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { CatmullRomCurve3, Color, InstancedMesh, Material, MeshStandardMaterial, Object3D, Vector3 } from "three";
import { CHAPTERS, DISTRICTS, V3, buildPath } from "./chapters";

/**
 * PHASE 3 GREYBOX. Primitive placeholders per district so camera pacing can be
 * judged before any Blender modelling. Each block here is replaced by a GLB in Phase 4.
 */

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PITCH = 20; // road grid pitch (m)
const ROAD = 6;
const X0 = -120, X1 = 170, Z0 = -100, Z1 = 140;

function useMaterials() {
  return useMemo(() => {
    const std = (color: string, extra: Partial<MeshStandardMaterial> = {}) =>
      Object.assign(new MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, flatShading: true }), extra);
    const glow = (color: string, emissive: string, intensity: number) =>
      std(color, { emissive: new Color(emissive), emissiveIntensity: intensity } as Partial<MeshStandardMaterial>);
    return {
      ground: std("#0f1729"),
      road: std("#172240"),
      pad: std("#1a2846"),
      tealDim: glow("#0c3a36", "#14b8a6", 0.45),
      block: std("#ffffff"),
      land: std("#36466e"),
      landDark: std("#253253"),
      dark: std("#0b1120"),
      teal: glow("#0c3a36", "#14b8a6", 1.4),
      violet: glow("#24124a", "#7c3aed", 1.6),
      warm: glow("#3b2a12", "#ffb057", 1.1),
      screen: glow("#041a18", "#14b8a6", 0.55),
    };
  }, []);
}

type BoxProps = { p: V3; s: V3; m: Material; r?: V3 };
const Box = ({ p, s, m, r }: BoxProps) => (
  <mesh position={p} rotation={r} material={m}>
    <boxGeometry args={s} />
  </mesh>
);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/**
 * Camera clearance: sample the whole flight path plus every chapter's sightline
 * (camera → target). A filler building is rejected if any sample passes over its
 * footprint lower than its roof + margin. Guarantees no clipping or blocked shots,
 * whatever the camera stops are tuned to.
 */
const CLEAR = (() => {
  const { cams } = buildPath();
  const curve = new CatmullRomCurve3(cams.map((v) => new Vector3(...v)), false, "centripetal");
  const pts: V3[] = curve.getPoints(800).map((p) => [p.x, p.y, p.z]);
  for (const c of CHAPTERS)
    for (let k = 0; k <= 40; k++) {
      const f = k / 40;
      pts.push([c.cam[0] + (c.target[0] - c.cam[0]) * f, c.cam[1] + (c.target[1] - c.cam[1]) * f, c.cam[2] + (c.target[2] - c.cam[2]) * f]);
    }
  return pts;
})();

function blocksCamera(x: number, z: number, w: number, d: number, h: number) {
  for (const [px, py, pz] of CLEAR) {
    if (py > h + 4) continue;
    if (Math.abs(px - x) < w / 2 + 5 && Math.abs(pz - z) < d / 2 + 5) return true;
  }
  return false;
}

/** Exclusion zones so filler buildings don't overlap set pieces or block key views. */
function excluded(x: number, z: number) {
  const near = (p: V3, r: number) => Math.hypot(x - p[0], z - p[2]) < r;
  const L = DISTRICTS.logistics;
  const inLog = Math.abs(x - L.center[0]) < L.size[0] / 2 + 6 && Math.abs(z - L.center[2]) < L.size[1] / 2 + 6;
  const heroView = Math.abs(x) < 16 && z > 70; // keep the workstation's window view open
  return (
    inLog || heroView ||
    near(DISTRICTS.hero, 16) || near(DISTRICTS.bank, 30) || near(DISTRICTS.query, 26) ||
    near(DISTRICTS.jobhunter, 30) || near(DISTRICTS.mongobolt, 18) || near(DISTRICTS.lab, 14) || near(DISTRICTS.gym, 14)
  );
}

function FillerCity({ mats }: { mats: ReturnType<typeof useMaterials> }) {
  const { buildings, windows } = useMemo(() => {
    const r = rng(7);
    const b: { x: number; z: number; w: number; d: number; h: number; c: number }[] = [];
    const lot = PITCH - ROAD;
    for (let x = X0; x < X1; x += PITCH) {
      for (let z = Z0; z < Z1; z += PITCH) {
        const cx = x + PITCH / 2, cz = z + PITCH / 2;
        if (excluded(cx, cz)) continue;
        const centre = Math.max(0, 1 - Math.hypot(cx - 20, cz - 10) / 160);
        const split = r() < 0.55;
        const cells = split ? [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] : [[0, 0]];
        for (const [ox, oz] of cells) {
          if (split && r() < 0.2) continue;
          const size = split ? lot / 2 - 1 : lot - 2;
          const h = 3 + r() * 10 + centre * centre * r() * 34;
          const q = { x: cx + ox * lot, z: cz + oz * lot, w: size * (0.75 + r() * 0.25), d: size * (0.75 + r() * 0.25), h, c: (r() * 4) | 0 };
          if (blocksCamera(q.x, q.z, q.w, q.d, q.h)) continue;
          b.push(q);
        }
      }
    }
    // Warm window bands on ~35% of buildings, on the face toward the default view (+z).
    const w = b.filter(() => r() < 0.35).map((q) => ({ x: q.x, z: q.z + q.d / 2 + 0.05, w: q.w * 0.7, h: Math.max(0.6, q.h * 0.08), y: q.h * (0.35 + r() * 0.45) }));
    return { buildings: b, windows: w };
  }, []);

  const bRef = useRef<InstancedMesh>(null);
  const wRef = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const o = new Object3D();
    const palette = ["#27334f", "#2d3b5e", "#222c47", "#34426a"].map((c) => new Color(c));
    buildings.forEach((q, i) => {
      o.position.set(q.x, q.h / 2, q.z);
      o.scale.set(q.w, q.h, q.d);
      o.updateMatrix();
      bRef.current!.setMatrixAt(i, o.matrix);
      bRef.current!.setColorAt(i, palette[q.c]);
    });
    bRef.current!.instanceMatrix.needsUpdate = true;
    if (bRef.current!.instanceColor) bRef.current!.instanceColor.needsUpdate = true;
    windows.forEach((q, i) => {
      o.position.set(q.x, q.y, q.z);
      o.scale.set(q.w, q.h, 0.1);
      o.updateMatrix();
      wRef.current!.setMatrixAt(i, o.matrix);
    });
    wRef.current!.instanceMatrix.needsUpdate = true;
  }, [buildings, windows]);

  return (
    <>
      <instancedMesh ref={bRef} args={[undefined, undefined, buildings.length]} material={mats.block}>
        <boxGeometry />
      </instancedMesh>
      <instancedMesh ref={wRef} args={[undefined, undefined, windows.length]} material={mats.warm}>
        <boxGeometry />
      </instancedMesh>
    </>
  );
}

function Roads({ mats }: { mats: ReturnType<typeof useMaterials> }) {
  const w = X1 - X0, d = Z1 - Z0;
  const xs: number[] = [], zs: number[] = [];
  for (let x = X0; x <= X1; x += PITCH) xs.push(x);
  for (let z = Z0; z <= Z1; z += PITCH) zs.push(z);
  return (
    <>
      <Box p={[(X0 + X1) / 2, -0.05, (Z0 + Z1) / 2]} s={[w + 260, 0.1, d + 260]} m={mats.ground} />
      {xs.map((x) => <Box key={`x${x}`} p={[x, 0.02, (Z0 + Z1) / 2]} s={[ROAD, 0.04, d]} m={mats.road} />)}
      {zs.map((z) => <Box key={`z${z}`} p={[(X0 + X1) / 2, 0.02, z]} s={[w, 0.04, ROAD]} m={mats.road} />)}
    </>
  );
}

function Workstation({ mats }: { mats: ReturnType<typeof useMaterials> }) {
  const o = DISTRICTS.hero;
  const P = (x: number, y: number, z: number) => add(o, [x, y, z]);
  const F = 20.2; // room floor height
  return (
    <group>
      <Box p={P(0, 10, 0)} s={[14, 20, 10]} m={mats.land} />
      <Box p={P(0, F - 0.1, 0)} s={[14, 0.2, 10]} m={mats.landDark} />
      <Box p={P(0, F + 4.6, 0)} s={[14, 0.3, 10]} m={mats.landDark} />
      <Box p={P(-6.9, F + 2.3, 0)} s={[0.2, 4.6, 10]} m={mats.landDark} />
      <Box p={P(6.9, F + 2.3, 0)} s={[0.2, 4.6, 10]} m={mats.landDark} />
      <Box p={P(0, F + 2.3, 4.9)} s={[14, 4.6, 0.2]} m={mats.landDark} />
      {/* floor-to-ceiling window frame at the front (z = 108) */}
      <Box p={P(0, F + 0.08, -5)} s={[14, 0.16, 0.25]} m={mats.dark} />
      <Box p={P(0, F + 4.3, -5)} s={[14, 0.5, 0.25]} m={mats.dark} />
      <Box p={P(-3.6, F + 2.2, -5)} s={[0.12, 4.3, 0.12]} m={mats.dark} />
      <Box p={P(3.6, F + 2.2, -5)} s={[0.12, 4.3, 0.12]} m={mats.dark} />
      {/* desk + monitor */}
      <Box p={P(0, F + 0.75, -3.4)} s={[1.8, 0.06, 0.8]} m={mats.land} />
      <Box p={P(-0.85, F + 0.37, -3.4)} s={[0.06, 0.74, 0.75]} m={mats.landDark} />
      <Box p={P(0.85, F + 0.37, -3.4)} s={[0.06, 0.74, 0.75]} m={mats.landDark} />
      <Box p={P(0, F + 0.92, -3.6)} s={[0.06, 0.3, 0.06]} m={mats.dark} />
      <Box p={P(0, F + 1.22, -3.62)} s={[0.95, 0.55, 0.04]} m={mats.dark} />
      <Box p={P(0, F + 1.22, -3.595)} s={[0.89, 0.49, 0.01]} m={mats.screen} />
      <pointLight position={P(0.7, F + 1.3, -3.1)} intensity={4} distance={5} color="#ffb57a" />
    </group>
  );
}

function Landmarks({ mats }: { mats: ReturnType<typeof useMaterials> }) {
  const b = DISTRICTS.bank, q = DISTRICTS.query, j = DISTRICTS.jobhunter, m = DISTRICTS.mongobolt;
  const L = DISTRICTS.logistics;
  return (
    <>
      {/* 01 Bank tower + server hall + 5 service blocks + key token */}
      <Box p={add(b, [0, 3, 0])} s={[36, 6, 26]} m={mats.landDark} />
      <Box p={add(b, [0, 36, 0])} s={[14, 60, 14]} m={mats.land} />
      <Box p={add(b, [0, 66.6, 0])} s={[10, 1.2, 10]} m={mats.teal} />
      {[-12, -6, 0, 6, 12].map((x) => <Box key={x} p={add(b, [x, 7.5, 11])} s={[3, 3, 3]} m={mats.teal} />)}
      <Box p={add(b, [14, 12, 12])} s={[1.2, 1.2, 1.2]} r={[0.6, 0.6, 0]} m={mats.violet} />

      {/* 02 Query engine: three wells → prism → billboard */}
      {([[-13, 5], [0, 12], [12, 3]] as [number, number][]).map(([x, z]) => (
        <mesh key={x} position={add(q, [x, 2, z])} material={mats.land}>
          <cylinderGeometry args={[3, 3, 4, 12]} />
        </mesh>
      ))}
      <mesh position={add(q, [0, 8, 0])} material={mats.violet}>
        <octahedronGeometry args={[3.2]} />
      </mesh>
      <Box p={add(q, [-2, 6.5, -18])} s={[0.6, 13, 0.6]} m={mats.dark} />
      <Box p={add(q, [-2, 14, -18])} s={[16, 8, 0.5]} r={[0, 0.56, 0]} m={mats.teal} />

      {/* 03 JobHunter factory: hall, conveyor, LLM scanner arch, ranked bins */}
      <Box p={add(j, [0, 6, -6])} s={[26, 12, 14]} m={mats.land} />
      <Box p={add(j, [0, 1.2, 8])} s={[44, 0.6, 3]} m={mats.dark} />
      <Box p={add(j, [0, 2.5, 5.8])} s={[0.6, 5, 0.6]} m={mats.landDark} />
      <Box p={add(j, [0, 2.5, 10.2])} s={[0.6, 5, 0.6]} m={mats.landDark} />
      <Box p={add(j, [0, 5, 8])} s={[1, 0.8, 5.2]} m={mats.violet} />
      {[5, 8, 11].map((z, i) => <Box key={z} p={add(j, [24, 1.5, z])} s={[3, 3, 2.5]} m={i === 0 ? mats.teal : mats.landDark} />)}

      {/* 04 Logistics district pad (the real road graph is generated at runtime in Phase 5) */}
      <Box p={add(L.center, [0, 0.06, 0])} s={[L.size[0], 0.08, L.size[1]]} m={mats.pad} />
      <Box p={add(L.center, [0, 0.12, -L.size[1] / 2])} s={[L.size[0], 0.06, 0.35]} m={mats.tealDim} />
      <Box p={add(L.center, [0, 0.12, L.size[1] / 2])} s={[L.size[0], 0.06, 0.35]} m={mats.tealDim} />
      <Box p={add(L.center, [-L.size[0] / 2, 0.12, 0])} s={[0.35, 0.06, L.size[1]]} m={mats.tealDim} />
      <Box p={add(L.center, [L.size[0] / 2, 0.12, 0])} s={[0.35, 0.06, L.size[1]]} m={mats.tealDim} />

      {/* 05 Mongo-Bolt station */}
      <mesh position={add(m, [0, 6, 0])} material={mats.land}>
        <cylinderGeometry args={[6, 6, 12, 20]} />
      </mesh>
      <mesh position={add(m, [0, 12.1, 0])} material={mats.teal}>
        <cylinderGeometry args={[6, 6, 0.3, 20]} />
      </mesh>
      <Box p={add(m, [0, 6, 6.3])} s={[1.5, 7, 0.4]} r={[0, 0, 0.45]} m={mats.violet} />

      {/* 06 Lab row: EHM-Cervix lab + FitTrackMe gym with scoreboard */}
      <Box p={add(DISTRICTS.lab, [0, 4, 0])} s={[12, 8, 10]} m={mats.land} />
      <mesh position={add(DISTRICTS.lab, [0, 8, 0])} material={mats.landDark}>
        <sphereGeometry args={[3.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <Box p={add(DISTRICTS.gym, [0, 5, 0])} s={[14, 10, 12]} m={mats.land} />
      <Box p={add(DISTRICTS.gym, [0, 12.5, 6])} s={[8, 3, 0.4]} m={mats.teal} />
    </>
  );
}

export function Greybox() {
  const mats = useMaterials();
  return (
    <>
      <Roads mats={mats} />
      <FillerCity mats={mats} />
      <Workstation mats={mats} />
      <Landmarks mats={mats} />
    </>
  );
}
