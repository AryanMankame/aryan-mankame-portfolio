"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, Color, Group, InstancedMesh, Material, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3,
} from "three";
import { rng } from "@/lib/graph/generate";
import { env } from "@/lib/three/env";
import { useModel } from "./assets";
import { CHAPTERS, DISTRICTS, V3 } from "./chapters";
import { shotSamples } from "./cinema";
import { facadeMaterials, setFacadeOffsets } from "./facade";

/** Road grid shared with PacketFlow. */
export const GRID = { PITCH: 20, ROAD: 6, X0: -120, X1: 170, Z0: -100, Z1: 140 };
const { PITCH, ROAD, X0, X1, Z0, Z1 } = GRID;

/** Kit footprints (w, d, h) at scale 1 — from blender/build_kit.py. */
const VARIANTS = { A: [7, 7, 6.5], B: [6.5, 6.5, 18.5], C: [12, 9, 23.6], D: [9.6, 9.6, 44.6], E: [12, 10.4, 8.4], F: [12, 12, 18.7], G: [10.6, 10.6, 49.8], H: [10, 9, 19.6] } as const;
type VKey = keyof typeof VARIANTS;
const TINTS = ["#a9b6d6", "#b8c2dc", "#9eabcb", "#c4cbe0", "#aab0d8", "#93a3c6", "#b3a9cf"].map((c) => new Color(c));
const CAR_PAINT = ["#e8ecf4", "#b8bfcc", "#1a1f2b", "#b4323c", "#2d4f8f", "#1f8f86", "#d9a52b"].map((c) => new Color(c));

/** Landmark footprints (x0, x1, z0, z1): roads, lights and traffic stop at these plazas. */
const BLOCKED: [number, number, number, number][] = [
  [-8, 8, 106, 120], [-89, -51, -8, 20], [-47, -13, -67, -31], [13, 60, -58, -29], [115, 135, -35, -15], [103, 142, 79, 93], [39, 113, 4, 56],
];
const inBlocked = (x: number, z: number, m = 0) => BLOCKED.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);

// ───────── camera clearance: never let a building block a camera move or a shot ─────────
const CLEAR = shotSamples();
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
  const nearCam = CHAPTERS.some((c) => c.cam[1] < 90 && Math.hypot(x - c.cam[0], z - c.cam[2]) < 17);
  return inLog || inLab || heroView || nearCam || near(DISTRICTS.hero, 16) || near(DISTRICTS.bank, 30) || near(DISTRICTS.query, 28) ||
    near(DISTRICTS.jobhunter, 33) || near(DISTRICTS.mongobolt, 16);
}

type Lot = { v: VKey; x: number; z: number; rot: number; s: number; sy: number; tint: number };

function layout() {
  const r = rng(7);
  const out: Lot[] = [];
  const curbs: [number, number][] = [];
  const parks: [number, number][] = [];
  const trees: [number, number, number][] = [];
  const lot = PITCH - ROAD;
  const place = (v: VKey, x: number, z: number) => {
    const rot = Math.floor(r() * 4);
    const s = 0.94 + r() * 0.1, sy = 0.9 + r() * 0.25;
    const [w0, d0, h0] = VARIANTS[v];
    const [w, d] = rot % 2 ? [d0, w0] : [w0, d0];
    if (blocksCamera(x, z, w * s, d * s, h0 * sy)) return;
    out.push({ v, x, z, rot, s, sy, tint: Math.floor(r() * TINTS.length) });
  };
  for (let x = X0; x < X1; x += PITCH)
    for (let z = Z0; z < Z1; z += PITCH) {
      const cx = x + PITCH / 2, cz = z + PITCH / 2;
      if (excluded(cx, cz)) continue;
      curbs.push([cx, cz]);
      const centre = Math.max(0, 1 - Math.hypot(cx - 20, cz - 10) / 150);
      const roll = r();
      if (roll < 0.08) {
        parks.push([cx, cz]);
        const n = 5 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) trees.push([cx + (r() - 0.5) * 11, cz + (r() - 0.5) * 11, 0.8 + r() * 0.5]);
      } else if (roll < 0.5) {
        for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          if (r() < 0.15) {
            trees.push([cx + (ox * lot) / 4, cz + (oz * lot) / 4, 0.9 + r() * 0.4]);
            continue;
          }
          place(r() < 0.35 + centre * 0.5 ? "B" : "A", cx + (ox * lot) / 4, cz + (oz * lot) / 4);
        }
      } else {
        const q = r();
        const v: VKey = centre > 0.5 ? (q < 0.25 ? "G" : q < 0.5 ? "D" : q < 0.75 ? "C" : "H") : q < 0.25 ? "E" : q < 0.5 ? "F" : q < 0.75 ? "H" : "C";
        place(v, cx, cz);
      }
    }
  return { lots: out, curbs, parks, trees };
}

/** Road intervals after clipping out landmark plazas. */
function roadIntervals() {
  const list: { axis: "x" | "z"; c: number; a: number; b: number }[] = [];
  const clip = (axis: "x" | "z", c: number, lo: number, hi: number) => {
    const cuts = BLOCKED.filter(([x0, x1, z0, z1]) => (axis === "x" ? c > x0 - ROAD / 2 && c < x1 + ROAD / 2 : c > z0 - ROAD / 2 && c < z1 + ROAD / 2))
      .map(([x0, x1, z0, z1]) => (axis === "x" ? [z0, z1] : [x0, x1]))
      .sort((p, q) => p[0] - q[0]);
    let cur = lo;
    for (const [s, e] of cuts) {
      if (s > cur + 4) list.push({ axis, c, a: cur, b: Math.min(s, hi) });
      cur = Math.max(cur, e);
    }
    if (hi > cur + 4) list.push({ axis, c, a: cur, b: hi });
  };
  for (let x = X0; x <= X1; x += PITCH) clip("x", x, Z0 - ROAD / 2, Z1 + ROAD / 2);
  for (let z = Z0; z <= Z1; z += PITCH) clip("z", z, X0 - ROAD / 2, X1 + ROAD / 2);
  return list;
}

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

function lightPoolTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,190,120,0.55)");
  g.addColorStop(0.45, "rgba(255,160,90,0.16)");
  g.addColorStop(1, "rgba(255,140,80,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export let cityStats = { buildings: 0, triangles: 0, lights: 0, cars: 0, trees: 0 };

type Car = { k: number; axis: "x" | "z"; c: number; a: number; b: number; s: number; dir: number; v: number };

export function City() {
  const kit = useModel("kit").scene;
  const gl = useThree((s) => s.gl);

  const built = useMemo(() => {
    kit.updateMatrixWorld(true);
    const g = new Group();
    const { lots, curbs, parks, trees } = layout();
    const roads = roadIntervals();
    const fac = facadeMaterials(gl.capabilities.getMaxAnisotropy(), env.quality === "high");
    const tmp = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0);
    let tris = 0, seed = 1;

    const addInstanced = (geo: BufferGeometry, mat: Material, mats: Matrix4[], colors?: Color[], facade?: boolean) => {
      if (!mats.length) return null;
      const im = new InstancedMesh(geo, mat, mats.length);
      mats.forEach((m, i) => {
        im.setMatrixAt(i, m);
        if (colors) im.setColorAt(i, colors[i]);
      });
      if (facade) setFacadeOffsets(im, seed++);
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      g.add(im);
      tris += ((geo.index ? geo.index.count : geo.attributes.position.count) / 3) * mats.length;
      return im;
    };
    const kitInstances = (name: string, M: Matrix4[], colorFor?: (matName: string, i: number) => Color | undefined) => {
      const ims: InstancedMesh[] = [];
      for (const p of partsOf(kit, name)) {
        const mn = (p.mat as MeshStandardMaterial).name;
        const mat = mn === "Facade" ? fac.officeInst : mn === "FacadeGlass" ? fac.glassInst : p.mat;
        const cols = colorFor ? M.map((_, i) => colorFor(mn, i)) : undefined;
        const im = addInstanced(p.geo, mat, M.map((m) => tmp.multiplyMatrices(m, p.m).clone()), cols?.every(Boolean) ? (cols as Color[]) : undefined, mn.startsWith("Facade"));
        if (im) ims.push(im);
      }
      return ims;
    };

    // buildings
    (Object.keys(VARIANTS) as VKey[]).forEach((v) => {
      const mine = lots.filter((l) => l.v === v);
      if (!mine.length) return;
      const M = mine.map((l) => new Matrix4().compose(new Vector3(l.x, 0, l.z), q.setFromAxisAngle(up, (l.rot * Math.PI) / 2).clone(), new Vector3(l.s, l.sy, l.s)));
      kitInstances(`Bldg_${v}`, M, (mn, i) => (mn === "Facade" ? TINTS[mine[i].tint] : undefined));
    });

    // sidewalks / curbs, park lawns, landmark plazas
    const box = new BoxGeometry(1, 1, 1);
    const o = new Object3D();
    const slabs = (list: [number, number, number, number, number][], mat: Material) => {
      const im = new InstancedMesh(box, mat, list.length);
      list.forEach(([x, z, w, d, h], i) => {
        o.position.set(x, h / 2, z);
        o.rotation.set(0, 0, 0);
        o.scale.set(w, h, d);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      });
      im.computeBoundingSphere();
      g.add(im);
      tris += 12 * list.length;
    };
    slabs(curbs.map(([x, z]) => [x, z, PITCH - ROAD, PITCH - ROAD, 0.16] as [number, number, number, number, number]), new MeshStandardMaterial({ color: "#2a3350", roughness: 0.95 }));
    slabs(parks.map(([x, z]) => [x, z, PITCH - ROAD - 1.2, PITCH - ROAD - 1.2, 0.24] as [number, number, number, number, number]), new MeshStandardMaterial({ color: "#1c3a35", roughness: 1 }));
    slabs(BLOCKED.map(([a, b, c, d]) => [(a + b) / 2, (c + d) / 2, b - a, d - c, 0.1] as [number, number, number, number, number]), new MeshStandardMaterial({ color: "#1f2742", roughness: 0.9 }));

    // roads + dashed lane markings
    const roadMat = new MeshStandardMaterial({ color: "#121a30", roughness: 0.85 });
    slabs(roads.map((rd) => (rd.axis === "x" ? [rd.c, (rd.a + rd.b) / 2, ROAD, rd.b - rd.a, 0.04] : [(rd.a + rd.b) / 2, rd.c, rd.b - rd.a, ROAD, 0.041]) as [number, number, number, number, number]), roadMat);
    const dashes: Matrix4[] = [];
    const flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
    for (const rd of roads)
      for (let s = rd.a + 3; s < rd.b - 3; s += 6) {
        const pos = rd.axis === "x" ? new Vector3(rd.c, 0.06, s + 1.2) : new Vector3(s + 1.2, 0.061, rd.c);
        const sc = rd.axis === "x" ? new Vector3(0.16, 2.4, 1) : new Vector3(2.4, 0.16, 1);
        dashes.push(new Matrix4().compose(pos, flat, sc));
      }
    addInstanced(new PlaneGeometry(1, 1), new MeshStandardMaterial({ color: "#8a93a8", roughness: 0.6 }), dashes);

    // street lights (every 40 m, alternating sides) + additive light pools on the road
    const lights: Matrix4[] = [], pools: Matrix4[] = [];
    let side = 1;
    for (const rd of roads)
      for (let s = rd.a + 8; s < rd.b - 8; s += 40) {
        side *= -1;
        const off = side * (ROAD / 2 + 0.9);
        const p = rd.axis === "x" ? new Vector3(rd.c + off, 0.16, s) : new Vector3(s, 0.16, rd.c + off);
        if (inBlocked(p.x, p.z, 2)) continue;
        // arm (+X in the model) points back over the road
        const yaw = rd.axis === "x" ? (side > 0 ? Math.PI : 0) : side > 0 ? Math.PI / 2 : -Math.PI / 2;
        const rq = new Quaternion().setFromAxisAngle(up, yaw);
        lights.push(new Matrix4().compose(p, rq, new Vector3(1, 1, 1)));
        const head = new Vector3(1.42, 0, 0).applyQuaternion(rq).add(p);
        pools.push(new Matrix4().compose(new Vector3(head.x, 0.075, head.z), flat, new Vector3(10, 10, 1)));
      }
    kitInstances("StreetLight", lights);
    addInstanced(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: lightPoolTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }), pools);

    // trees
    const tr = rng(3);
    kitInstances("Tree", trees.map(([x, z, s]) => new Matrix4().compose(new Vector3(x, 0.2, z), new Quaternion().setFromAxisAngle(up, tr() * 6.28), new Vector3(s, s * (0.9 + tr() * 0.3), s))));

    // traffic: cars on the longer road intervals, two lanes, U-turn at the ends
    const cr = rng(5);
    const longRoads = roads.filter((rd) => rd.b - rd.a > 50);
    const cars: Car[] = Array.from({ length: 46 }, (_, k) => {
      const rd = longRoads[Math.floor(cr() * longRoads.length)];
      return { k, ...rd, s: rd.a + 4 + cr() * (rd.b - rd.a - 8), dir: cr() < 0.5 ? 1 : -1, v: 7 + cr() * 7 };
    });
    const identity = cars.map(() => new Matrix4());
    const carMeshes = kitInstances("Car", identity, (mn, i) => (mn === "CarPaint" ? CAR_PAINT[i % CAR_PAINT.length] : undefined));
    carMeshes.forEach((m) => (m.frustumCulled = false));

    cityStats = { buildings: lots.length, triangles: Math.round(tris), lights: lights.length, cars: cars.length, trees: trees.length };
    return { g, cars, carMeshes };
  }, [kit, gl]);

  // drive the traffic
  const o = useMemo(() => new Object3D(), []);
  useFrame((_, dt) => {
    const step = env.reduced ? 0 : Math.min(dt, 0.1);
    for (const c of built.cars) {
      c.s += c.dir * c.v * step;
      if (c.s > c.b - 3) c.dir = -1;
      if (c.s < c.a + 3) c.dir = 1;
      const lane = 1.5;
      if (c.axis === "x") {
        o.position.set(c.c - c.dir * lane, 0.05, c.s);
        o.rotation.set(0, c.dir > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
      } else {
        o.position.set(c.s, 0.05, c.c + c.dir * lane);
        o.rotation.set(0, c.dir > 0 ? 0 : Math.PI, 0);
      }
      o.updateMatrix();
      for (const m of built.carMeshes) m.setMatrixAt(c.k, o.matrix);
    }
    for (const m of built.carMeshes) m.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh position={[(X0 + X1) / 2, -0.05, (Z0 + Z1) / 2]}>
        <boxGeometry args={[X1 - X0 + 700, 0.1, Z1 - Z0 + 700]} />
        <meshStandardMaterial color="#0b1222" roughness={1} />
      </mesh>
      <primitive object={built.g} />
    </>
  );
}
