"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, LineBasicMaterial, LineSegments, MeshBasicMaterial, Object3D, Vector3 } from "three";
import { env, ramp } from "@/lib/three/env";
import { scrollState } from "@/lib/three/scroll";

/**
 * Data packets (small glowing cubes) travelling along the road grid between districts.
 * Routes are Manhattan paths over road intersections; two lanes per route (one each way).
 * In the Skyline chapter every route lights up.
 */
const HUB: Record<string, [number, number]> = {
  hero: [0, 100], bank: [-60, 20], query: [-20, -20], jobhunter: [40, -20],
  logistics: [60, 0], mongo: [120, -20], labrow: [120, 80],
};
const ROUTES: [string, string][] = [
  ["hero", "bank"], ["hero", "logistics"], ["hero", "labrow"], ["bank", "query"], ["query", "jobhunter"],
  ["jobhunter", "logistics"], ["logistics", "mongo"], ["mongo", "labrow"], ["bank", "jobhunter"],
  ["query", "mongo"], ["logistics", "labrow"], ["bank", "logistics"],
];
const PER_LANE = 5;
const LANE = 1.3;

function lanes() {
  const out: { pts: Vector3[]; lens: number[]; total: number }[] = [];
  for (const [a, b] of ROUTES) {
    const [ax, az] = HUB[a], [bx, bz] = HUB[b];
    const corner: [number, number] = [bx, az];
    for (const dir of [1, -1]) {
      const raw: [number, number][] = dir === 1 ? [[ax, az], corner, [bx, bz]] : [[bx, bz], corner, [ax, az]];
      // offset to the right-hand lane of travel
      const pts = raw.map(([x, z], i) => {
        const [px, pz] = raw[Math.max(0, i - 1)], [nx, nz] = raw[Math.min(raw.length - 1, i + 1)];
        let dx = nx - px, dz = nz - pz;
        const L = Math.hypot(dx, dz) || 1;
        dx /= L;
        dz /= L;
        return new Vector3(x - dz * LANE, 0.55, z + dx * LANE);
      });
      const lens = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
      out.push({ pts, lens, total: lens.reduce((s, l) => s + l, 0) });
    }
  }
  return out;
}

export function PacketFlow() {
  const { im, routes, lines, lineMat } = useMemo(() => {
    const routes = lanes().filter((r) => r.total > 1);
    const im = new InstancedMesh(new BoxGeometry(0.7, 0.42, 0.7), new MeshBasicMaterial({ toneMapped: false }), routes.length * PER_LANE);
    const teal = new Color("#14b8a6").multiplyScalar(1.7), violet = new Color("#8b5cf6").multiplyScalar(1.6);
    const colors = Array.from({ length: im.count }, (_, i) => (i % 3 === 0 ? violet : teal));
    colors.forEach((c, i) => im.setColorAt(i, c));
    im.frustumCulled = false;
    // route lines, lit up in the skyline chapter
    const seg: number[] = [];
    routes.forEach((r) => r.pts.slice(1).forEach((p, i) => seg.push(r.pts[i].x, 0.12, r.pts[i].z, p.x, 0.12, p.z)));
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(seg, 3));
    const lineMat = new LineBasicMaterial({ color: new Color("#14b8a6").multiplyScalar(1.6), transparent: true, opacity: 0.12, toneMapped: false });
    return { im, routes, lines: new LineSegments(g, lineMat), lineMat };
  }, []);

  const o = useMemo(() => new Object3D(), []);
  const v = useMemo(() => new Vector3(), []);
  useFrame((s) => {
    const T = env.reduced ? 0 : s.clock.elapsedTime;
    lineMat.opacity = 0.12 + 0.75 * ramp(scrollState.t, 6.3, 7);
    let k = 0;
    routes.forEach((r, ri) => {
      for (let j = 0; j < PER_LANE; j++) {
        let d = (T * (9 + (ri % 4)) + (j * r.total) / PER_LANE + ri * 13) % r.total;
        let i = 0;
        while (i < r.lens.length - 1 && d > r.lens[i]) d -= r.lens[i++];
        v.lerpVectors(r.pts[i], r.pts[i + 1], r.lens[i] ? Math.min(1, d / r.lens[i]) : 0);
        o.position.copy(v);
        o.updateMatrix();
        im.setMatrixAt(k++, o.matrix);
      }
    });
    im.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <primitive object={im} />
      <primitive object={lines} />
    </>
  );
}
