"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from "three";
import { scrollState } from "@/lib/three/scroll";
import { CHAPTERS, buildPath } from "./chapters";

/** Fraction of each transition spent holding still at the chapter (each side). */
const HOLD = 0.2;
const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);

/**
 * Flies the camera along a Catmull-Rom path through the chapter stops.
 * Reads scrollState.t every frame (no React state). Holds at each stop,
 * eases between them, and frames the subject away from the HTML panel.
 */
export function CameraRig({ reduced }: { reduced: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);

  const { pos, tgt, uOf } = useMemo(() => {
    const { cams, targets, chapterIndex } = buildPath();
    const last = cams.length - 1;
    return {
      pos: new CatmullRomCurve3(cams.map((v) => new Vector3(...v)), false, "centripetal"),
      tgt: new CatmullRomCurve3(targets.map((v) => new Vector3(...v)), false, "centripetal"),
      uOf: (c: number) => chapterIndex[c] / last,
    };
  }, []);

  const p = useRef(new Vector3());
  const g = useRef(new Vector3());
  const look = useRef<Vector3 | null>(null);

  // Desktop: panel on the left → push the subject right. Portrait: panel at the bottom → push it up.
  useEffect(() => {
    const { width: w, height: h } = size;
    if (w >= 900) camera.setViewOffset(w, h, -w * 0.16, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.17, w, h);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useFrame((_, delta) => {
    const n = CHAPTERS.length;
    const t = Math.min(Math.max(scrollState.t, 0), n - 1);
    const i = Math.min(Math.floor(t), n - 2);
    const e = smooth(clamp01((t - i - HOLD) / (1 - 2 * HOLD)));
    const u = uOf(i) + (uOf(i + 1) - uOf(i)) * e;

    pos.getPoint(u, p.current);
    tgt.getPoint(u, g.current);

    // Portrait screens see a narrower slice: back the camera away from its target.
    if (size.width < size.height) {
      const pullOf = (c: number) => CHAPTERS[c].portraitPull ?? 1;
      const pull = pullOf(i) + (pullOf(i + 1) - pullOf(i)) * e;
      const k = 1 + (1 - size.width / size.height) * 1.1 * pull;
      p.current.sub(g.current).multiplyScalar(k).add(g.current);
    }

    if (!look.current || reduced) {
      camera.position.copy(p.current);
      look.current = (look.current ?? new Vector3()).copy(g.current);
    } else {
      const k = 1 - Math.exp(-Math.min(delta, 0.1) * 5);
      camera.position.lerp(p.current, k);
      look.current.lerp(g.current, k);
    }
    camera.lookAt(look.current);
  });

  return null;
}
