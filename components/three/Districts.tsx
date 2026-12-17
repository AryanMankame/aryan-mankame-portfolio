"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { AdditiveBlending, BoxGeometry, CanvasTexture, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace, Vector3 } from "three";
import { env, ramp } from "@/lib/three/env";
import { scrollState } from "@/lib/three/scroll";
import { useModel } from "./assets";
import { DISTRICTS } from "./chapters";
import { billboardScreen, counterScreen, editorScreen, gaugeAngle, gaugeScreen, labScreen, scoreboardScreen, signScreen, terminalScreen } from "./screens";

const near = (c: number, r = 1.6) => Math.abs(scrollState.t - c) < r;
const time = (s: { clock: { elapsedTime: number } }) => (env.reduced ? 0 : s.clock.elapsedTime);
const glowBasic = (hex: string, k = 2.2) => new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(k), toneMapped: false });

/** Move a point along a polyline by distance d (returns into `out`). */
function along(pts: Vector3[], lens: number[], d: number, out: Vector3) {
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) return out.lerpVectors(pts[i], pts[i + 1], lens[i] ? d / lens[i] : 0);
    d -= lens[i];
  }
  return out.copy(pts[pts.length - 1]);
}
const segLens = (pts: Vector3[]) => pts.slice(1).map((p, i) => p.distanceTo(pts[i]));

// ═════════════════════════ 00 · Workstation ═════════════════════════
function Hero() {
  const scene = useModel("hero").scene;
  const term = useMemo(() => terminalScreen(), []);
  useLayoutEffect(() => {
    (scene.getObjectByName("Screen") as Mesh).material = term.material;
    const s2 = scene.getObjectByName("Screen2") as Mesh | undefined;
    if (s2) s2.material = editorScreen().material;
    term.tick(0, env.reduced);
  }, [scene, term]);
  useFrame((_, dt) => near(0, 1.2) && term.tick(Math.min(dt, 0.1), env.reduced));
  const pools = useMemo(() => heroLightPools(), []);
  return (
    <>
      <primitive object={scene} position={DISTRICTS.hero} />
      {/* baked-style light pools instead of point lights: every real light costs every pixel of the city */}
      <primitive object={pools} position={DISTRICTS.hero} />
    </>
  );
}

/** Warm lamp + teal monitor spill + pendant pool on the desk/floor, as additive decals. */
function heroLightPools() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.5, "rgba(255,255,255,0.25)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  const group = new Group();
  const F = 20.2, DZ = F + 0.75;
  const add = (color: string, k: number, px: number, py: number, pz: number, w: number, d: number) => {
    const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: tex, color: new Color(color).multiplyScalar(k), transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(px, py, pz);
    group.add(m);
  };
  // three.js local coords of the hero district (blender y → -z)
  add("#ffb06b", 0.55, 0.62, DZ + 0.035, -3.35, 1.3, 0.9);   // desk lamp on the desk top
  add("#2dd4bf", 0.22, 0.0, DZ + 0.034, -3.25, 1.5, 0.7);    // monitor spill
  add("#ffcf9a", 0.32, 0.0, F + 0.02, -3.0, 4.2, 3.4);       // pendant pool on the floor/rug
  add("#7c3aed", 0.18, -5.9, F + 0.02, -3.2, 1.6, 1.6);      // rack LEDs
  return group;
}

// ═════════════════════════ 01 · Bank tower ═════════════════════════
function Bank() {
  const scene = useModel("bank").scene;
  const counter = useMemo(() => counterScreen(), []);
  const r = useMemo(() => {
    const svc = [0, 1, 2, 3, 4].map((i) => scene.getObjectByName(`Service_${i}`)!);
    return {
      svc,
      baseX: svc.map((o) => o.position.x),
      merged: scene.getObjectByName("Service_Merged")!,
      keys: [0, 1, 2].map((i) => scene.getObjectByName(`Key_${i}`)!),
      screen: scene.getObjectByName("Counter_Screen") as Mesh,
    };
  }, [scene]);
  const st = useRef({ after: false, drawn: false, flip: 1 });

  useLayoutEffect(() => {
    r.screen.material = counter.material;
    counter.draw(false);
  }, [r, counter]);

  useFrame((s, dt) => {
    if (!near(1, 2.2)) return;
    // 5 database-dependent services slide together and merge into one shared service
    const m = ramp(scrollState.t, 0.72, 0.98);
    r.svc.forEach((o, i) => {
      o.position.x = r.baseX[i] * (1 - m);
      const k = 1 - ramp(m, 0.55, 0.9);
      o.scale.setScalar(Math.max(1e-4, k));
      o.visible = k > 0.01;
    });
    const mk = ramp(m, 0.7, 1);
    r.merged.scale.setScalar(Math.max(1e-4, mk));
    r.merged.visible = mk > 0.01;

    // counter flips 30 min → <1 min once merged
    const after = m > 0.97;
    if (after !== st.current.after) {
      st.current.after = after;
      st.current.flip = env.reduced ? 0.99 : 0;
    }
    if (st.current.flip < 1) {
      st.current.flip = Math.min(1, st.current.flip + dt * 3.2);
      if (st.current.flip >= 0.5 && st.current.drawn !== after) {
        counter.draw(after);
        st.current.drawn = after;
      }
      r.screen.scale.y = Math.max(0.03, Math.abs(Math.cos(Math.PI * st.current.flip)));
    }

    // short-lived OAuth tokens: orbit, shrink to nothing, get re-issued
    const T = time(s);
    r.keys.forEach((k, i) => {
      const a = T * 0.45 + i * 2.094;
      k.position.set(Math.cos(a) * 12.5, 22 + i * 10, Math.sin(a) * 12.5);
      k.rotation.set(0, -a, 0.2);
      const life = (T * 0.2 + i / 3) % 1;
      const sc = life < 0.06 ? life / 0.06 : 1 - ((life - 0.06) / 0.94) * 0.9;
      k.scale.setScalar(1.7 * sc);
    });
  });
  return <primitive object={scene} position={DISTRICTS.bank} />;
}

// ═════════════════════════ 02 · Query engine ═════════════════════════
const WELLS: [number, number][] = [[-13, 5], [0, 12], [12, 3]]; // three.js (x, z) — mirrors blender/build_districts.py
function Query() {
  const scene = useModel("query").scene;
  const bb = useMemo(() => billboardScreen(), []);
  const packets = useMemo(() => {
    const paths = WELLS.map(([x, z]) => [new Vector3(x, 3.2, z), new Vector3(x, 5, z), new Vector3(x * 0.35, 6.6, z * 0.35), new Vector3(0, 7.2, 0)]);
    const im = new InstancedMesh(new BoxGeometry(0.55, 0.55, 0.55), glowBasic("#14b8a6", 1.7), paths.length * 5);
    return { im, paths, lens: paths.map(segLens) };
  }, []);
  const r = useMemo(() => {
    const beams = scene.getObjectByName("Beams") as Mesh;
    beams.material = (beams.material as MeshStandardMaterial).clone();
    const prism = scene.getObjectByName("Prism") as Mesh;
    prism.material = new MeshStandardMaterial({ color: "#3b1d8a", emissive: new Color("#7c3aed"), emissiveIntensity: 1.15, roughness: 0.18, metalness: 0.2, flatShading: true });
    return { prism, beams, beamMat: beams.material as MeshStandardMaterial };
  }, [scene]);
  const acc = useRef(1);

  useLayoutEffect(() => {
    (scene.getObjectByName("Billboard_Screen") as Mesh).material = bb.material;
    bb.draw(0);
    ["HDFS", "Oracle", "PostgreSQL"].forEach((t, i) => ((scene.getObjectByName(`Sign_${i}`) as Mesh).material = signScreen(t).material));
  }, [scene, bb]);

  const o = useMemo(() => new Object3D(), []);
  useFrame((s, dt) => {
    if (!near(2, 2)) return;
    const T = time(s);
    r.prism.rotation.y = T * 0.5;
    r.beamMat.emissiveIntensity = 1.1 + 0.5 * Math.sin(T * 3);
    acc.current += dt;
    if (acc.current > 0.25 && Math.abs(scrollState.t - 2) < 0.7) {
      acc.current = 0;
      bb.draw(T); // only animate the billboard while we're actually at this chapter
    }
    let k = 0;
    packets.paths.forEach((p, pi) => {
      const L = packets.lens[pi].reduce((a, b) => a + b, 0);
      for (let j = 0; j < 5; j++) {
        along(p, packets.lens[pi], ((T * 5 + j * (L / 5) + pi * 2) % L), o.position);
        o.updateMatrix();
        packets.im.setMatrixAt(k++, o.matrix);
      }
    });
    packets.im.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={DISTRICTS.query}>
      <primitive object={scene} />
      <primitive object={packets.im} />
    </group>
  );
}

// ═════════════════════════ 03 · JobHunter factory ═════════════════════════
const BIN_Z = [4.6, 8, 11.4];
const RANK = [new Color("#2dd4bf").multiplyScalar(1.8), new Color("#fbbf24").multiplyScalar(1.6), new Color("#94a3b8").multiplyScalar(0.9)];
const SCAN = new Color("#a78bfa").multiplyScalar(2.4);
const RAW = new Color("#e6ebf5").multiplyScalar(0.95);
function Factory() {
  const scene = useModel("factory").scene;
  const gauge = useMemo(() => gaugeScreen(), []);
  const r = useMemo(() => {
    const card = scene.getObjectByName("Card") as Mesh;
    card.visible = false;
    const N = 12;
    const cards = new InstancedMesh(card.geometry, new MeshBasicMaterial({ toneMapped: false }), N);
    const paths = Array.from({ length: N }, (_, i) => [
      new Vector3(-12, 1.6, 2.6), new Vector3(-12, 1.5, 8), new Vector3(24.2, 1.5, 8), new Vector3(26.5, 0.7, BIN_Z[i % 3]),
    ]);
    return { cards, paths, lens: paths.map(segLens), needle: scene.getObjectByName("Needle")!, scan: scene.getObjectByName("ScanBar")! };
  }, [scene]);
  const needleA = useRef(-gaugeAngle(26));
  const o = useMemo(() => new Object3D(), []);

  useLayoutEffect(() => {
    (scene.getObjectByName("Gauge_Face") as Mesh).material = gauge.material;
    r.needle.rotation.set(0, 0, -gaugeAngle(26));
  }, [scene, gauge, r]);

  useFrame((s, dt) => {
    if (!near(3, 2)) return;
    const T = time(s);
    // latency needle: 26 s → under 3 s as you arrive
    const target = -gaugeAngle(26 + (2.5 - 26) * ramp(scrollState.t, 2.7, 2.97));
    needleA.current += (target - needleA.current) * (env.reduced ? 1 : 1 - Math.exp(-dt * 6));
    r.needle.rotation.z = needleA.current;
    r.scan.position.y = 3.2 + 1.3 * Math.sin(T * 2.6);
    // job-post cards: hall → belt → LLM scanner arch → ranked bins
    const N = r.paths.length;
    for (let i = 0; i < N; i++) {
      const L = r.lens[i].reduce((a, b) => a + b, 0);
      const d = (T * 4.2 + (i * L) / N) % L;
      along(r.paths[i], r.lens[i], d, o.position);
      o.rotation.set(0, d > L - 3 ? (d - (L - 3)) * 0.8 : 0, 0);
      o.updateMatrix();
      r.cards.setMatrixAt(i, o.matrix);
      const x = o.position.x;
      r.cards.setColorAt(i, x < 1 ? RAW : x < 3.2 ? SCAN : RANK[i % 3]);
    }
    r.cards.instanceMatrix.needsUpdate = true;
    if (r.cards.instanceColor) r.cards.instanceColor.needsUpdate = true;
  });
  return (
    <group position={DISTRICTS.jobhunter}>
      <primitive object={scene} />
      <primitive object={r.cards} />
    </group>
  );
}

// ═════════════════════════ 05 · Mongo-Bolt ═════════════════════════
function Mongo() {
  const scene = useModel("mongo").scene;
  const r = useMemo(() => {
    const bolt = scene.getObjectByName("Bolt") as Mesh;
    bolt.material = (bolt.material as MeshStandardMaterial).clone();
    const N = 16;
    const im = new InstancedMesh(new BoxGeometry(0.6, 0.6, 0.6), glowBasic("#8b5cf6", 1.6), N);
    return { boltMat: bolt.material as MeshStandardMaterial, im, phase: Array.from({ length: N }, (_, i) => (i / N) * Math.PI * 2) };
  }, [scene]);
  const ring = useRef<Group>(null);
  const o = useMemo(() => new Object3D(), []);
  useFrame((s, dt) => {
    if (!near(5, 2)) return;
    const T = time(s);
    r.boltMat.emissiveIntensity = 1.05 + 1.6 * Math.pow(Math.max(0, Math.sin(T * 6)), 10);
    r.phase.forEach((p, i) => {
      // cached reads: packets speed up sharply as they pass the bolt (front, +Z)
      const boost = Math.exp(-((Math.atan2(Math.sin(p - Math.PI / 2), Math.cos(p - Math.PI / 2))) ** 2) / 0.25);
      r.phase[i] = p + (env.reduced ? 0 : dt * (0.5 + 3.2 * boost));
      o.position.set(Math.cos(r.phase[i]) * 8.5, 0, Math.sin(r.phase[i]) * 8.5);
      o.scale.set(1 + boost * 1.8, 1, 1);
      o.rotation.y = -r.phase[i];
      o.updateMatrix();
      r.im.setMatrixAt(i, o.matrix);
    });
    r.im.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={DISTRICTS.mongobolt}>
      <primitive object={scene} />
      <group ref={ring} position={[0, 6.2, 0]} rotation={[(12 * Math.PI) / 180, 0, 0]}>
        <primitive object={r.im} />
      </group>
    </group>
  );
}

// ═════════════════════════ 06 · Lab row ═════════════════════════
function LabRow() {
  const scene = useModel("labrow").scene;
  const score = useMemo(() => scoreboardScreen(), []);
  const last = useRef(-1);
  useLayoutEffect(() => {
    (scene.getObjectByName("Scoreboard_Screen") as Mesh).material = score.material;
    (scene.getObjectByName("Lab_Screen") as Mesh).material = labScreen().material;
    score.draw(0);
  }, [scene, score]);
  useFrame(() => {
    if (!near(6, 1.6)) return;
    const p = env.reduced ? 1 : ramp(scrollState.t, 5.55, 5.97);
    if (Math.abs(p - last.current) > 0.01) {
      last.current = p;
      score.draw(p);
    }
  });
  return <primitive object={scene} position={DISTRICTS.labrow} />;
}

export function Districts() {
  return (
    <>
      <Hero />
      <Bank />
      <Query />
      <Factory />
      <Mongo />
      <LabRow />
    </>
  );
}
