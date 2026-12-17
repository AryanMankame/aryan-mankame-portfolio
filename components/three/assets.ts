import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { Mesh, MeshStandardMaterial } from "three";
import { env } from "@/lib/three/env";
import { MODEL_URLS } from "./asset-manifest";
import { facadeMaterials } from "./facade";

/** Self-hosted Draco decoder (public/draco) — no third-party CDN. */
export const DRACO = "/draco/";

/** Content-hashed URLs (models are cached as immutable, so a new file must mean a new URL). */
export const MODELS = MODEL_URLS;

export type ModelKey = keyof typeof MODELS;

const tuned = new WeakSet<object>();
const GLOW: Record<string, number> = { GlowTeal: 1.25, GlowViolet: 1.05, GlowWarm: 1.35, GlowWhite: 1.2, GlowRed: 1.8 };
/**
 * Load a district GLB. First use: swap Blender's placeholder Facade/FacadeGlass materials for the
 * procedural window materials, and cap emission so the single bloom pass stays restrained.
 * (Instanced kit buildings get their per-instance facade materials in City.tsx.)
 */
export function useModel(k: ModelKey) {
  const gltf = useGLTF(MODELS[k], DRACO);
  const gl = useThree((s) => s.gl);
  if (!tuned.has(gltf)) {
    tuned.add(gltf);
    const fac = k === "kit" ? null : facadeMaterials(gl.capabilities.getMaxAnisotropy(), env.quality === "high");
    gltf.scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const m = mesh.material as MeshStandardMaterial;
      if (fac && m.name === "Facade") mesh.material = fac.office;
      else if (fac && m.name === "FacadeGlass") mesh.material = fac.glass;
      else if (m && "emissiveIntensity" in m && m.emissiveIntensity > 1 && !tuned.has(m)) {
        // per-colour glow levels: high enough to bloom, low enough that ACES keeps the hue
        tuned.add(m);
        m.emissiveIntensity = GLOW[m.name] ?? 1.3;
        if (m.name === "GlowViolet") m.color.set("#2a1260");
        if (m.name === "GlowTeal") m.color.set("#062f2b");
      }
    });
  }
  return gltf;
}
export const preloadModels = () => Object.values(MODELS).forEach((u) => useGLTF.preload(u, DRACO));
