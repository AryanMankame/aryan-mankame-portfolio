import { Vector3 } from "three";
import type { V3 } from "./chapters";
import { CHAPTERS } from "./chapters";

/**
 * Scroll → film. Pure function of the scroll coordinate t (t = i when chapter i is centred).
 *
 *   hold i ── exit i (ease-in, accelerating) ─┤CUT├─ entry i+1 (ease-out, slam & settle) ── hold i+1
 *
 * The cut sits exactly mid-transition, masked by a flash + zoom blur, with letterbox bars,
 * an FOV punch and a touch of roll. Scrolling backwards plays the same edit in reverse.
 */
export const HOLD = 0.2;           // fraction of each transition spent holding at a stop (each side)
export const BASE_FOV = 45;

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const easeIn = (x: number) => x * x * x;
const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);
const lerp3 = (out: Vector3, a: V3, b: V3, k: number) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);

export type Shot = {
  pos: Vector3;
  tgt: Vector3;
  fov: number;
  roll: number;
  /** Chapter whose shot is on screen; a change means a hard cut (camera must snap). */
  shot: number;
  /** 0 at a hold → 1 at the cut. */
  bars: number;
  flash: number;
  blur: number;
  /** Title card: chapter index (or -1) and its 0→1 progress. */
  title: number;
  titleP: number;
  /** Chapter pair for per-chapter portrait pull blending. */
  i: number;
  mix: number;
};

export const makeShot = (): Shot => ({ pos: new Vector3(), tgt: new Vector3(), fov: BASE_FOV, roll: 0, shot: 0, bars: 0, flash: 0, blur: 0, title: -1, titleP: 0, i: 0, mix: 0 });

export function evalShot(tRaw: number, out: Shot): Shot {
  const n = CHAPTERS.length;
  const t = Math.min(Math.max(tRaw, 0), n - 1);
  const i = Math.min(Math.floor(t), n - 2);
  const f = t - i;
  const A = CHAPTERS[i], B = CHAPTERS[i + 1];
  out.i = i;
  out.bars = out.flash = out.blur = 0;
  out.title = -1;
  out.titleP = 0;
  out.roll = 0;
  out.fov = BASE_FOV;

  if (f <= HOLD) {
    lerp3(out.pos, A.cam, A.cam, 0);
    lerp3(out.tgt, A.target, A.target, 0);
    out.shot = i;
    out.mix = 0;
    return out;
  }
  if (f >= 1 - HOLD) {
    lerp3(out.pos, B.cam, B.cam, 0);
    lerp3(out.tgt, B.target, B.target, 0);
    out.shot = i + 1;
    out.mix = 1;
    return out;
  }

  const g = (f - HOLD) / (1 - 2 * HOLD); // 0..1 across the edit
  out.bars = Math.sin(Math.PI * g);
  out.flash = Math.exp(-(((g - 0.5) / 0.045) ** 2));
  out.blur = Math.exp(-(((g - 0.5) / 0.12) ** 2));

  if (g < 0.5) {
    const a = easeIn(g / 0.5);
    const ex = A.exit ?? { cam: A.cam, target: A.target };
    lerp3(out.pos, A.cam, ex.cam, a);
    lerp3(out.tgt, A.target, ex.target, a);
    out.fov = BASE_FOV + 15 * a;
    out.roll = (ex.roll ?? 0) * a;
    out.shot = i;
    out.mix = 0;
  } else {
    const b = clamp01((g - 0.5) / 0.5);
    const k = easeOut(b);
    const en = B.entry ?? { cam: B.cam, target: B.target };
    lerp3(out.pos, en.cam, B.cam, k);
    lerp3(out.tgt, en.target, B.target, k);
    out.fov = BASE_FOV + 18 * (1 - k);
    out.roll = (en.roll ?? 0) * (1 - k);
    out.shot = i + 1;
    out.mix = 1;
    out.title = i + 1;
    out.titleP = b;
  }
  return out;
}

/** Points along every camera move + sightline, used to keep filler buildings out of shot. */
export function shotSamples(): V3[] {
  const pts: V3[] = [];
  const seg = (a: V3, b: V3, n = 60) => {
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
    }
  };
  for (const c of CHAPTERS) {
    seg(c.cam, c.target, 40);
    if (c.exit) {
      seg(c.cam, c.exit.cam);
      seg(c.exit.cam, c.exit.target, 40);
    }
    if (c.entry) {
      seg(c.entry.cam, c.cam);
      seg(c.entry.cam, c.entry.target, 40);
    }
  }
  return pts;
}
