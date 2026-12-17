"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { env } from "@/lib/three/env";
import { fx } from "@/lib/three/fx";
import { useModel } from "./assets";

/**
 * The "Copilot drone" — a nod to the container-dev Copilot agent. It rides just ahead
 * of the camera in the upper-right of the frame, lagging slightly so it feels like it's
 * leading you between districts. Subtle by design.
 */
export function Drone() {
  const kit = useModel("kit").scene;
  const camera = useThree((s) => s.camera);
  const drone = useMemo(() => {
    const d = kit.getObjectByName("Drone")!.clone(true);
    d.scale.setScalar(0.72);
    // translucent spinning discs instead of glowing white ones (no bloom flare)
    const blur = new MeshBasicMaterial({ color: new Color("#cbd5e1"), transparent: true, opacity: 0.28, depthWrite: false });
    d.traverse((o) => {
      if (o.name.startsWith("Rotor_")) o.traverse((m) => ((m as Mesh).isMesh ? ((m as Mesh).material = blur) : null));
    });
    return d;
  }, [kit]);
  const rotors = useMemo(() => [0, 1, 2, 3].map((i) => drone.getObjectByName(`Rotor_${i}`)!), [drone]);
  const goal = useRef(new Vector3());
  const tmp = useMemo(() => ({ f: new Vector3(), r: new Vector3(), u: new Vector3() }), []);
  const ready = useRef(false);
  const lastCut = useRef(0);

  useFrame((s, dt) => {
    const T = env.reduced ? 0 : s.clock.elapsedTime;
    camera.getWorldDirection(tmp.f);
    tmp.r.crossVectors(tmp.f, camera.up).normalize();
    tmp.u.crossVectors(tmp.r, tmp.f).normalize();
    goal.current.copy(camera.position).addScaledVector(tmp.f, 17).addScaledVector(tmp.r, 4.6).addScaledVector(tmp.u, 3.3 + Math.sin(T * 1.6) * 0.2);
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 2.2);
    const cut = fx.cut !== lastCut.current;
    lastCut.current = fx.cut;
    if (!ready.current || env.reduced || cut) {
      drone.position.copy(goal.current);
      ready.current = true;
    } else drone.position.lerp(goal.current, k);
    // stay level: only yaw toward the travel direction (+ a gentle bank), never pitch with the camera
    const yaw = Math.atan2(tmp.f.x, tmp.f.z);
    let dy = yaw - drone.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    drone.rotation.set(0, drone.rotation.y + dy * (env.reduced ? 1 : k), Math.sin(T * 1.1) * 0.05 - dy * 0.4, "YXZ");
    if (!env.reduced) rotors.forEach((r, i) => (r.rotation.y += dt * (38 + i)));
  });

  return <primitive object={drone} />;
}
