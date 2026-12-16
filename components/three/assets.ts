import { useGLTF } from "@react-three/drei";
import type { Mesh, MeshStandardMaterial } from "three";

/** Self-hosted Draco decoder (public/draco) — no third-party CDN. */
export const DRACO = "/draco/";

export const MODELS = {
  hero: "/models/hero.glb",
  bank: "/models/bank.glb",
  query: "/models/query.glb",
  factory: "/models/factory.glb",
  mongo: "/models/mongo.glb",
  labrow: "/models/labrow.glb",
  kit: "/models/kit.glb",
} as const;

export type ModelKey = keyof typeof MODELS;

const tuned = new WeakSet<object>();
/** Load a district GLB. First use tones down Blender emission strengths so bloom stays restrained. */
export function useModel(k: ModelKey) {
  const gltf = useGLTF(MODELS[k], DRACO);
  if (!tuned.has(gltf)) {
    tuned.add(gltf);
    gltf.scene.traverse((o) => {
      const m = (o as Mesh).material as MeshStandardMaterial | undefined;
      if (m && "emissiveIntensity" in m && m.emissiveIntensity > 1 && !tuned.has(m)) {
        tuned.add(m);
        m.emissiveIntensity = Math.min(1.7, m.emissiveIntensity * 0.72);
      }
    });
  }
  return gltf;
}
export const preloadModels = () => Object.values(MODELS).forEach((u) => useGLTF.preload(u, DRACO));
