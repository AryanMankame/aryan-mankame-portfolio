"use client";

import { useMemo } from "react";
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, Group, InstancedMesh, Material, Matrix4, Mesh,
  MeshStandardMaterial, Object3D, Quaternion, Vector3,
} from "three";
import { rng } from "@/lib/graph/generate";
import { useModel } from "./assets";
import { CHAPTERS, DISTRICTS, V3, buildPath } from "./chapters";

/** Road grid shared with PacketFlow. */
export const GRID = { PITCH: 20, ROAD: 6, X0: -120, X1: 170, Z0: -100, Z1: 140 };
const { PITCH, ROAD, X0, X1, Z0, Z1 } = GRID;

/** Kit variant footprints (w, d, h) at scale 1 — from blender/build_kit.py. */
const VARIANTS = { A: [6, 6, 5.6], B: [6, 6, 15], C: [12, 8, 22.7], D: [9, 9, 42.6], E: [12, 10, 7.8], F: [12, 12, 18.3] } as const;
type VKey = keyof typeof VARIANTS;

const TINTS = ["#3b4b74", "#46567f", "#34426b", "#4e5e8b", "#403f70", "#2f3d63"].map((c) => new Color(c));

// ───────── camera clearance: never let a building block the flight path or a chapter's view ─────────
const CLEAR: V3[] = (() => {
  const { cams } = buildPath();
  const curve = new CatmullRomCurve3(cams.map((v) => new Vector3(...v)), false, "centripetal");
  const pts: V3[] = curve.getPoints(900).map((p) => [p.x, p.y, p.z]);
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

function excluded(x: number, z: number) {
  const near = (p: V3, r: number) => Math.hypot(x - p[0], z - p[2]) < r;
  const L = DISTRICTS.logistics;
  const inLog = Math.abs(x - L.center[0]) < L.size[0] / 2 + 6 && Math.abs(z - L.center[2]) < L.size[1] / 2 + 6;
  const lab = DISTRICTS.labrow;
  const inLab = Math.abs(x - lab[0]) < 27 && Math.abs(z - lab[2]) < 13;
  const heroView = Math.abs(x) < 16 && z > 70;
  // keep a clear bubble around every camera stop that sits near street level
  const nearCam = CHAPTERS.some((c) => c.cam[1] < 90 && Math.hypot(x - c.cam[0], z - c.cam[2]) < 17);
  return inLog || inLab || heroView || nearCam || near(DISTRICTS.hero, 16) || near(DISTRICTS.bank, 30) || near(DISTRICTS.query, 28) ||
    near(DISTRICTS.jobhunter, 33) || near(DISTRICTS.mongobolt, 16);
}

type Lot = { v: VKey; x: number; z: number; rot: number; s: number; sy: number; tint: number; litA: boolean; litB: boolean };

function layout(): Lot[] {
  const r = rng(7);
  const out: Lot[] = [];
  const lot = PITCH - ROAD;
  const place = (v: VKey, x: number, z: number) => {
    const rot = Math.floor(r() * 4);
    const s = 0.9 + r() * 0.15, sy = 0.85 + r() * 0.35;
    const [w0, d0, h0] = VARIANTS[v];
    const [w, d] = rot % 2 ? [d0, w0] : [w0, d0];
    if (blocksCamera(x, z, w * s, d * s, h0 * sy)) return;
    out.push({ v, x, z, rot, s, sy, tint: Math.floor(r() * TINTS.length), litA: r() < 0.42, litB: r() < 0.3 });
  };
  for (let x = X0; x < X1; x += PITCH)
    for (let z = Z0; z < Z1; z += PITCH) {
      const cx = x + PITCH / 2, cz = z + PITCH / 2;
      if (excluded(cx, cz)) continue;
      const centre = Math.max(0, 1 - Math.hypot(cx - 20, cz - 10) / 150);
      if (r() < 0.45) {
        for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          if (r() < 0.15) continue;
          place(r() < 0.35 + centre * 0.5 ? "B" : "A", cx + (ox * lot) / 4, cz + (oz * lot) / 4);
        }
      } else {
        const q = r();
        const v: VKey = centre > 0.45 && q < 0.45 ? "D" : q < 0.35 ? "C" : q < 0.7 ? "F" : "E";
        place(v, cx, cz);
      }
    }
  return out;
}

/** Collect a kit node's meshes with their transforms relative to the kit root. */
function partsOf(root: Object3D, name: string) {
  const node = root.getObjectByName(name);
  const parts: { geo: BufferGeometry; mat: Material; m: Matrix4 }[] = [];
  node?.traverse((o) => {
    if ((o as Mesh).isMesh) {
      const mesh = o as Mesh;
      parts.push({ geo: mesh.geometry, mat: mesh.material as Material, m: mesh.matrixWorld.clone() });
    }
  });
  return parts;
}

export let cityStats = { buildings: 0, triangles: 0 };

export function City() {
  const kit = useModel("kit").scene;

  const group = useMemo(() => {
    kit.updateMatrixWorld(true);
    const g = new Group();
    const lots = layout();
    const litWindow = new MeshStandardMaterial({ color: "#2a1d0c", emissive: new Color("#ffb057"), emissiveIntensity: 1.9, roughness: 0.9 });
    const tmp = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
    let tris = 0;

    const lotMatrix = (l: Lot) => new Matrix4().compose(new Vector3(l.x, 0, l.z), q.setFromAxisAngle(up, (l.rot * Math.PI) / 2).clone(), new Vector3(l.s, l.sy, l.s));

    const addInstanced = (geo: BufferGeometry, mat: Material, mats: Matrix4[], colors?: Color[]) => {
      if (!mats.length) return;
      const im = new InstancedMesh(geo, mat, mats.length);
      mats.forEach((m, i) => {
        im.setMatrixAt(i, m);
        if (colors) im.setColorAt(i, colors[i]);
      });
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      g.add(im);
      tris += ((geo.index ? geo.index.count : geo.attributes.position.count) / 3) * mats.length;
    };

    (Object.keys(VARIANTS) as VKey[]).forEach((v) => {
      const mine = lots.filter((l) => l.v === v);
      if (!mine.length) return;
      const M = mine.map(lotMatrix);
      for (const p of partsOf(kit, `Bldg_${v}`)) {
        const isWall = (p.mat as MeshStandardMaterial).name === "Building";
        addInstanced(p.geo, p.mat, M.map((m) => tmp.multiplyMatrices(m, p.m).clone()), isWall ? mine.map((l) => TINTS[l.tint]) : undefined);
      }
      for (const [suffix, key] of [["WinA", "litA"], ["WinB", "litB"]] as const) {
        for (const p of partsOf(kit, `Bldg_${v}_${suffix}`)) {
          const lit: Matrix4[] = [], dark: Matrix4[] = [];
          mine.forEach((l, i) => (l[key] ? lit : dark).push(tmp.multiplyMatrices(M[i], p.m).clone()));
          addInstanced(p.geo, litWindow, lit);
          addInstanced(p.geo, p.mat, dark);
        }
      }
    });
    cityStats = { buildings: lots.length, triangles: Math.round(tris) };
    return g;
  }, [kit]);

  return (
    <>
      <Ground />
      <primitive object={group} />
    </>
  );
}

function Ground() {
  const { ground, roads } = useMemo(() => {
    const ground = new MeshStandardMaterial({ color: "#0d1426", roughness: 1 });
    const roadMat = new MeshStandardMaterial({ color: "#151e37", roughness: 1 });
    const w = X1 - X0, d = Z1 - Z0;
    const xs: number[] = [], zs: number[] = [];
    for (let x = X0; x <= X1; x += PITCH) xs.push(x);
    for (let z = Z0; z <= Z1; z += PITCH) zs.push(z);
    const geo = new BoxGeometry(1, 1, 1);
    const im = new InstancedMesh(geo, roadMat, xs.length + zs.length);
    const o = new Object3D();
    let i = 0;
    for (const x of xs) {
      o.position.set(x, 0.02, (Z0 + Z1) / 2);
      o.scale.set(ROAD, 0.04, d + ROAD);
      o.updateMatrix();
      im.setMatrixAt(i++, o.matrix);
    }
    for (const z of zs) {
      o.position.set((X0 + X1) / 2, 0.021, z);
      o.scale.set(w + ROAD, 0.04, ROAD);
      o.updateMatrix();
      im.setMatrixAt(i++, o.matrix);
    }
    im.computeBoundingSphere();
    return { ground, roads: im };
  }, []);
  return (
    <>
      <mesh position={[(X0 + X1) / 2, -0.05, (Z0 + Z1) / 2]} material={ground}>
        <boxGeometry args={[X1 - X0 + 600, 0.1, Z1 - Z0 + 600]} />
      </mesh>
      <primitive object={roads} />
    </>
  );
}
