import {
  CanvasTexture, Color, InstancedBufferAttribute, type InstancedMesh, MeshStandardMaterial, NoColorSpace,
  RepeatWrapping, SRGBColorSpace,
} from "three";
import { rng } from "@/lib/graph/generate";

/**
 * Procedural building facades, painted once on canvases at load (zero texture downloads).
 * Blender exports facade faces with UVs in metres; these textures tile at true scale:
 *   office: 8 bays × 3 m by 8 floors × 3.5 m   glass: 8 bays × 2 m by 8 floors × 3.6 m
 * Three maps per style — albedo, emissive (lit rooms) and roughness (glass is glossy,
 * walls are matte) — so environment reflections only appear on the glass.
 */

type Style = "office" | "glass";
const SPEC = {
  office: { cols: 8, rows: 8, bayM: 3, floorM: 3.5, lit: 0.34, cool: 0.07, blinds: 0.12 },
  glass: { cols: 8, rows: 8, bayM: 2, floorM: 3.6, lit: 0.22, cool: 0.1, blinds: 0.08 },
};

function paint(style: Style, S: number, seed: number) {
  const sp = SPEC[style];
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return { c, x: c.getContext("2d")! };
  };
  const A = mk(), E = mk(), R = mk();
  const r = rng(seed);
  const cw = S / sp.cols, ch = S / sp.rows;

  // base: wall
  A.x.fillStyle = style === "office" ? "#e6eaf2" : "#3a4866";
  A.x.fillRect(0, 0, S, S);
  E.x.fillStyle = "#000";
  E.x.fillRect(0, 0, S, S);
  R.x.fillStyle = style === "office" ? "rgb(220,220,220)" : "rgb(90,90,90)";
  R.x.fillRect(0, 0, S, S);

  for (let j = 0; j < sp.rows; j++) {
    for (let i = 0; i < sp.cols; i++) {
      const x0 = i * cw, y0 = j * ch; // canvas y grows with height (glTF UVs, flipY = false)
      // window rectangle inside the cell
      const wx = x0 + cw * (style === "office" ? 0.13 : 0.04);
      const ww = cw * (style === "office" ? 0.74 : 0.92);
      const wy = y0 + ch * (style === "office" ? 0.3 : 0.14);
      const wh = ch * (style === "office" ? 0.6 : 0.82);
      const f = Math.max(2, Math.round(cw * 0.035)); // frame thickness

      // frame
      A.x.fillStyle = "#273049";
      A.x.fillRect(wx - f, wy - f, ww + 2 * f, wh + 2 * f);
      R.x.fillStyle = "rgb(150,150,150)";
      R.x.fillRect(wx - f, wy - f, ww + 2 * f, wh + 2 * f);

      // glass (dark, glossy) with a sky reflection streak
      const g = A.x.createLinearGradient(0, wy, 0, wy + wh);
      g.addColorStop(0, "#0f1628");
      g.addColorStop(1, style === "glass" ? "#2a3d5e" : "#1e2a44");
      A.x.fillStyle = g;
      A.x.fillRect(wx, wy, ww, wh);
      A.x.save();
      A.x.beginPath();
      A.x.rect(wx, wy, ww, wh);
      A.x.clip();
      A.x.fillStyle = "rgba(150,175,230,0.16)";
      A.x.beginPath();
      const sx = wx + ww * r();
      A.x.moveTo(sx, wy + wh);
      A.x.lineTo(sx + ww * 0.35, wy + wh);
      A.x.lineTo(sx - ww * 0.15, wy);
      A.x.lineTo(sx - ww * 0.5, wy);
      A.x.fill();
      A.x.restore();
      R.x.fillStyle = style === "glass" ? "rgb(18,18,18)" : "rgb(34,34,34)";
      R.x.fillRect(wx, wy, ww, wh);

      // room behind the glass
      const q = r();
      if (q < sp.lit + sp.cool) {
        const cool = q >= sp.lit;
        const eg = E.x.createLinearGradient(0, wy, 0, wy + wh);
        if (cool) {
          eg.addColorStop(0, "#1d5d73");
          eg.addColorStop(1, "#8fd8f0");
        } else {
          const k = 0.75 + r() * 0.25;
          eg.addColorStop(0, `rgba(${Math.round(255 * k)},${Math.round(140 * k)},${Math.round(70 * k)},1)`);
          eg.addColorStop(1, `rgba(255,${Math.round(214 * k)},${Math.round(150 * k)},1)`);
        }
        E.x.fillStyle = eg;
        E.x.fillRect(wx, wy, ww, wh);
        // ceiling light strip
        E.x.fillStyle = cool ? "#d6f6ff" : "#fff1d6";
        E.x.fillRect(wx + ww * 0.12, wy + wh * 0.9, ww * 0.76, Math.max(2, wh * 0.035));
        // desks, chairs, people — dark silhouettes near the floor
        E.x.fillStyle = "rgba(10,8,6,0.85)";
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const dx = wx + ww * (0.08 + r() * 0.7);
          E.x.fillRect(dx, wy, ww * (0.16 + r() * 0.14), wh * (0.18 + r() * 0.08));
          if (r() < 0.5) E.x.fillRect(dx + ww * 0.05, wy, ww * 0.05, wh * (0.32 + r() * 0.12));
        }
        if (cool) {
          E.x.fillStyle = "#e8fbff";
          E.x.fillRect(wx + ww * (0.2 + r() * 0.4), wy + wh * 0.26, ww * 0.14, wh * 0.08); // monitor
        }
        A.x.fillStyle = cool ? "#0e2a33" : "#2b1f14";
        A.x.fillRect(wx, wy, ww, wh);
      } else if (q < sp.lit + sp.cool + sp.blinds) {
        // half-drawn blinds, dimly lit
        for (let y = wy + wh; y > wy + wh * 0.35; y -= Math.max(3, wh * 0.06)) {
          E.x.fillStyle = "rgba(120,80,45,1)";
          E.x.fillRect(wx, y - wh * 0.035, ww, wh * 0.03);
          A.x.fillStyle = "#3b3a44";
          A.x.fillRect(wx, y - wh * 0.035, ww, wh * 0.03);
        }
      }

      // mullion + transom
      A.x.fillStyle = "#273049";
      const mw = Math.max(2, f * 0.7);
      if (style === "office") {
        A.x.fillRect(wx + ww / 2 - mw / 2, wy, mw, wh);
        A.x.fillRect(wx, wy + wh * 0.72, ww, mw);
      } else {
        A.x.fillRect(wx, wy + wh * 0.5, ww, mw * 0.6);
      }
      E.x.fillStyle = "#000";
      if (style === "office") E.x.fillRect(wx + ww / 2 - mw / 2, wy, mw, wh);
    }
    // floor slab line
    A.x.fillStyle = style === "office" ? "#cfd5e2" : "#1c2538";
    A.x.fillRect(0, j * ch, S, Math.max(2, ch * 0.03));
  }

  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new CanvasTexture(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    t.repeat.set(1 / (sp.cols * sp.bayM), 1 / (sp.rows * sp.floorM));
    return t;
  };
  return { map: tex(A.c, true), emissiveMap: tex(E.c, true), roughnessMap: tex(R.c, false) };
}

export type FacadeSet = { office: MeshStandardMaterial; glass: MeshStandardMaterial; officeInst: MeshStandardMaterial; glassInst: MeshStandardMaterial };

let cache: FacadeSet | null = null;

/** Build (once) the facade materials. `instanced` variants read a per-instance UV offset. */
export function facadeMaterials(maxAniso: number, hi: boolean): FacadeSet {
  if (cache) return cache;
  const S = hi ? 2048 : 1024;
  const make = (style: Style, instanced: boolean) => {
    const t = paint(style, S, style === "office" ? 11 : 23);
    [t.map, t.emissiveMap, t.roughnessMap].forEach((x) => (x.anisotropy = Math.min(8, maxAniso))); // 16× on ~200 buildings was a GPU hog
    const m = new MeshStandardMaterial({
      ...t,
      color: new Color("#ffffff"),
      emissive: new Color("#ffffff"),
      emissiveIntensity: style === "office" ? 1.35 : 1.15,
      roughness: 1,
      metalness: style === "glass" ? 0.25 : 0,
      envMapIntensity: style === "glass" ? 1.1 : 0.6,
    });
    m.name = style === "office" ? "Facade" : "FacadeGlass";
    if (instanced) {
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace("#include <uv_pars_vertex>", "#include <uv_pars_vertex>\nattribute vec2 aFacadeOffset;")
          .replace(
            "#include <uv_vertex>",
            `#include <uv_vertex>
#ifdef USE_INSTANCING
  vMapUv += aFacadeOffset; vEmissiveMapUv += aFacadeOffset; vRoughnessMapUv += aFacadeOffset;
#endif`,
          );
      };
      m.customProgramCacheKey = () => `facade-inst-${style}`;
    }
    return m;
  };
  cache = { office: make("office", false), glass: make("glass", false), officeInst: make("office", true), glassInst: make("glass", true) };
  return cache;
}

/** Give each instance its own slice of the facade (different lit offices per building). */
export function setFacadeOffsets(im: InstancedMesh, seed: number) {
  const r = rng(seed);
  const a = new Float32Array(im.count * 2);
  for (let i = 0; i < im.count; i++) {
    a[i * 2] = Math.floor(r() * 8) / 8;
    a[i * 2 + 1] = Math.floor(r() * 8) / 8;
  }
  im.geometry = im.geometry.clone();
  im.geometry.setAttribute("aFacadeOffset", new InstancedBufferAttribute(a, 2));
}
