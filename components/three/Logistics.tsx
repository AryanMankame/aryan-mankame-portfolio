"use client";

import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry, Color, CylinderGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, TorusGeometry, Vector3,
} from "three";
import { clamp01, env } from "@/lib/three/env";
import { getGraph, getPlayground, pickNode, runRoute, subscribePlayground, type PlaygroundState } from "@/lib/three/playground";
import { scrollState } from "@/lib/three/scroll";
import { useModel } from "./assets";
import { DISTRICTS } from "./chapters";

const L = DISTRICTS.logistics;
const IDLE = new Color("#3a4872");
const VISITED = new Color("#8b5cf6").multiplyScalar(1.5);
const PATH = new Color("#2dd4bf").multiplyScalar(2.4);
const START = new Color("#2dd4bf").multiplyScalar(3.2);
const END = new Color("#fbbf24").multiplyScalar(2.6);
const isActive = () => Math.abs(scrollState.t - 4) < 0.55;

export function Logistics() {
  const g = getGraph();
  const kit = useModel("kit").scene;

  const b = useMemo(() => {
    const o = new Object3D();
    // streets
    const roads = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: "#26335a", roughness: 0.9 }), g.edges.length);
    g.edges.forEach((e, i) => {
      const a = g.nodes[e.a], c = g.nodes[e.b];
      const dx = c.x - a.x, dz = c.z - a.z;
      o.position.set((a.x + c.x) / 2, 0.16, (a.z + c.z) / 2);
      o.rotation.set(0, Math.atan2(-dz, dx), 0);
      o.scale.set(Math.hypot(dx, dz), 0.06, 0.6);
      o.updateMatrix();
      roads.setMatrixAt(i, o.matrix);
    });
    roads.computeBoundingSphere();
    // intersections
    const nodes = new InstancedMesh(new CylinderGeometry(0.42, 0.42, 0.22, 8), new MeshBasicMaterial({ toneMapped: false }), g.size);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    g.nodes.forEach((n, i) => {
      o.position.set(n.x, 0.24, n.z);
      o.updateMatrix();
      nodes.setMatrixAt(i, o.matrix);
      nodes.setColorAt(i, IDLE);
    });
    nodes.computeBoundingSphere();
    // glowing route (one stretched box per path segment)
    const route = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: PATH, toneMapped: false }), 256);
    route.count = 0;
    route.frustumCulled = false;
    // start / end / hover rings
    const ring = (c: Color, r = 1.1) => {
      const m = new Mesh(new TorusGeometry(r, 0.14, 6, 24), new MeshBasicMaterial({ color: c, toneMapped: false }));
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      return m;
    };
    // delivery vans (scaled-down kit van)
    const vans = [0, 1].map(() => {
      const v = kit.getObjectByName("Van")!.clone(true);
      v.scale.setScalar(0.42);
      v.visible = false;
      return v;
    });
    // pad
    const padMat = new MeshStandardMaterial({ color: "#111a31", roughness: 1 });
    const hit = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    return { roads, nodes, route, startRing: ring(START), endRing: ring(END), hoverRing: ring(new Color("#e6ebf5").multiplyScalar(1.4), 0.8), vans, padMat, hit };
  }, [g, kit]);

  // animation state for the current run
  const anim = useRef<{ s: PlaygroundState; t0: number; shownVisited: number; pathLen: number[]; total: number } | null>(null);
  const clock = useRef(0);
  const hover = useRef<number | null>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const autoRan = useRef(false);

  useEffect(() => {
    const apply = (s: PlaygroundState) => {
      // reset colours, then mark start/end
      for (let i = 0; i < g.size; i++) b.nodes.setColorAt(i, IDLE);
      if (s.start !== null) b.nodes.setColorAt(s.start, START);
      if (s.end !== null) b.nodes.setColorAt(s.end, END);
      b.nodes.instanceColor!.needsUpdate = true;
      b.route.count = 0;
      b.vans.forEach((v) => (v.visible = false));
      const place = (m: Mesh, id: number | null) => {
        m.visible = id !== null;
        if (id !== null) m.position.set(g.nodes[id].x, 0.4, g.nodes[id].z);
      };
      place(b.startRing, s.start);
      place(b.endRing, s.end);
      const pathLen = s.path.slice(1).map((id, i) => {
        const a = g.nodes[s.path[i]], c = g.nodes[id];
        return Math.hypot(c.x - a.x, c.z - a.z);
      });
      anim.current = { s, t0: clock.current, shownVisited: 0, pathLen, total: pathLen.reduce((x, y) => x + y, 0) };
    };
    apply(getPlayground());
    return subscribePlayground(apply);
  }, [g, b]);

  const o = useMemo(() => new Object3D(), []);
  const p = useMemo(() => new Vector3(), []);
  useFrame((st, dt) => {
    clock.current += dt;
    const t = scrollState.t;
    if (Math.abs(t - 4) > 2.5) return;

    // first arrival: run a demo route so there's something to see before anyone clicks
    if (!autoRan.current && t > 3.75 && getPlayground().start === null) {
      autoRan.current = true;
      runRoute(g.nearest(-27, -17), g.nearest(28, 18));
    }

    const T = st.clock.elapsedTime;
    const pulse = 1 + Math.sin(T * 4) * 0.12;
    b.startRing.scale.setScalar(pulse);
    b.endRing.scale.setScalar(pulse);
    if (hover.current !== null && isActive()) {
      const n = g.nodes[hover.current];
      b.hoverRing.visible = true;
      b.hoverRing.position.set(n.x, 0.42, n.z);
    } else b.hoverRing.visible = false;

    const a = anim.current;
    if (!a || a.s.end === null) return;
    const e = env.reduced ? 1e3 : clock.current - a.t0;

    // 1) search frontier, in the exact order Dijkstra settled the nodes
    const Dv = Math.min(1.4, 0.35 + a.s.visited.length * 0.004);
    const nVis = Math.floor(a.s.visited.length * clamp01(e / Dv));
    if (nVis > a.shownVisited) {
      for (let k = a.shownVisited; k < nVis; k++) {
        const id = a.s.visited[k];
        if (id !== a.s.start && id !== a.s.end) b.nodes.setColorAt(id, VISITED);
      }
      a.shownVisited = nVis;
      b.nodes.instanceColor!.needsUpdate = true;
    }
    if (e < Dv) return;

    // 2) shortest path draws in
    const Dp = 0.7;
    const reveal = a.total * clamp01((e - Dv) / Dp);
    let acc = 0, count = 0;
    for (let i = 0; i < a.pathLen.length && acc < reveal; i++) {
      const A = g.nodes[a.s.path[i]], C = g.nodes[a.s.path[i + 1]];
      const f = Math.min(1, (reveal - acc) / a.pathLen[i]);
      const dx = (C.x - A.x) * f, dz = (C.z - A.z) * f;
      o.position.set(A.x + dx / 2, 0.36, A.z + dz / 2);
      o.rotation.set(0, Math.atan2(-dz, dx), 0);
      o.scale.set(Math.hypot(dx, dz) + 0.3, 0.18, 0.42);
      o.updateMatrix();
      b.route.setMatrixAt(count++, o.matrix);
      acc += a.pathLen[i];
      if (f === 1 && a.s.path[i + 1] !== a.s.end) b.nodes.setColorAt(a.s.path[i + 1], PATH);
    }
    b.route.count = count;
    b.route.instanceMatrix.needsUpdate = true;
    b.nodes.instanceColor!.needsUpdate = true;
    if (e < Dv + Dp || a.total === 0) return;

    // 3) delivery vans drive the route (ping-pong)
    b.vans.forEach((v, vi) => {
      v.visible = true;
      const speed = 11;
      const cyc = (((e - Dv - Dp) * speed + vi * a.total * 0.5) % (2 * a.total));
      let d = cyc < a.total ? cyc : 2 * a.total - cyc;
      let i = 0;
      while (i < a.pathLen.length - 1 && d > a.pathLen[i]) d -= a.pathLen[i++];
      const A = g.nodes[a.s.path[i]], C = g.nodes[a.s.path[i + 1]];
      const f = a.pathLen[i] ? d / a.pathLen[i] : 0;
      p.set(A.x + (C.x - A.x) * f, 0.2, A.z + (C.z - A.z) * f);
      const dir = cyc < a.total ? 1 : -1;
      v.position.copy(p);
      v.rotation.set(0, Math.atan2(-(C.z - A.z) * dir, (C.x - A.x) * dir), 0);
    });
  });

  const local = (e: ThreeEvent<PointerEvent>) => g.nearest(e.point.x - L.center[0], e.point.z - L.center[2]);

  return (
    <group position={L.center}>
      <mesh position={[0, 0.05, 0]} material={b.padMat}>
        <boxGeometry args={[L.size[0], 0.1, L.size[1]]} />
      </mesh>
      <primitive object={b.roads} />
      <primitive object={b.nodes} />
      <primitive object={b.route} />
      <primitive object={b.startRing} />
      <primitive object={b.endRing} />
      <primitive object={b.hoverRing} />
      {b.vans.map((v, i) => <primitive key={i} object={v} />)}
      {/* invisible hit plane: snap clicks/taps to the nearest intersection */}
      <mesh
        position={[0, 0.3, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={b.hit}
        onPointerMove={(e) => {
          if (!isActive()) return;
          hover.current = local(e);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hover.current = null;
          document.body.style.cursor = "";
        }}
        onPointerDown={(e) => {
          down.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
        }}
        onPointerUp={(e) => {
          const d = down.current;
          down.current = null;
          if (!d || !isActive()) return;
          if (Math.hypot(e.nativeEvent.clientX - d.x, e.nativeEvent.clientY - d.y) < 8) pickNode(local(e));
        }}
      >
        <planeGeometry args={[L.size[0], L.size[1]]} />
      </mesh>
    </group>
  );
}
