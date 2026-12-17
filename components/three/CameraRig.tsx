"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { fx } from "@/lib/three/fx";
import { scrollState } from "@/lib/three/scroll";
import { CHAPTERS, INTRO } from "./chapters";
import { evalShot, makeShot } from "./cinema";

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const smooth01 = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

/**
 * Plays the scroll-driven edit (components/three/cinema.ts):
 * - snaps on every hard cut (no smear between shots), damps lightly within a shot
 * - opening dolly-out from the monitor close-up to the hero shot
 * - FOV punch + roll, and publishes letterbox/flash/blur/title state to `fx`
 * - frames the subject away from the HTML panel (desktop: right, portrait: up)
 */
export function CameraRig({ reduced }: { reduced: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const shot = useMemo(makeShot, []);
  const look = useRef(new Vector3());
  const pos = useMemo(() => new Vector3(), []);
  const tgt = useMemo(() => new Vector3(), []);
  const state = useRef({ init: false, lastShot: -1, intro: reduced ? 1 : -1 });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const s = state.current;
    evalShot(scrollState.t, shot);
    pos.copy(shot.pos);
    tgt.copy(shot.tgt);
    const roll = shot.roll;
    let fov = shot.fov, bars = shot.bars;

    // opening shot: only when the page starts at the top
    if (s.intro < 0) s.intro = scrollState.t > 0.02 ? 1 : 0;
    let frame = 1;
    if (s.intro < 1) {
      s.intro = Math.min(1, s.intro + dt / (scrollState.t > 0.02 ? 0.35 : 3.4));
      const k = easeInOut(s.intro);
      pos.set(INTRO.cam[0], INTRO.cam[1], INTRO.cam[2]).lerp(shot.pos, k);
      tgt.set(INTRO.target[0], INTRO.target[1], INTRO.target[2]).lerp(shot.tgt, k);
      fov = 28 + (fov - 28) * k;
      bars = Math.max(bars, 1 - smooth01((s.intro - 0.5) / 0.5));
      frame = k;
    }

    // portrait screens see a narrower slice: back away from the target
    if (size.width < size.height) {
      const pullOf = (c: number) => CHAPTERS[Math.min(c, CHAPTERS.length - 1)].portraitPull ?? 1;
      const pull = pullOf(shot.i) + (pullOf(shot.i + 1) - pullOf(shot.i)) * shot.mix;
      pos.sub(tgt).multiplyScalar(1 + (1 - size.width / size.height) * 1.1 * pull * frame).add(tgt);
    }

    const cut = shot.shot !== s.lastShot;
    if (!s.init || cut || reduced) {
      camera.position.copy(pos);
      look.current.copy(tgt);
      if (s.init && cut) fx.cut++;
      s.init = true;
      s.lastShot = shot.shot;
    } else {
      const k = 1 - Math.exp(-dt * 14);
      camera.position.lerp(pos, k);
      look.current.lerp(tgt, k);
    }

    // lens + framing offset (eased in during the intro so the close-up is centred)
    camera.fov = fov;
    const { width: w, height: h } = size;
    if (w >= 900) camera.setViewOffset(w, h, -w * 0.16 * frame, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.17 * frame, w, h);
    camera.updateProjectionMatrix();
    camera.lookAt(look.current);
    if (roll) camera.rotateZ(roll);

    fx.active = true;
    fx.bars = bars;
    fx.flash = reduced ? 0 : shot.flash;
    fx.blur = reduced ? 0 : shot.blur;
    fx.title = shot.title;
    fx.titleP = shot.titleP;
  });

  return null;
}
