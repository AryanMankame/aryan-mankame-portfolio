import { CanvasTexture, Color, MeshBasicMaterial, SRGBColorSpace } from "three";

/**
 * Canvas-texture "screens" painted in the browser (crisp text, zero texture downloads).
 * Every string here is a fact from content/profile.ts — nothing invented.
 * Textures use flipY=false to match glTF UV orientation.
 */

const TEAL = "#2dd4bf", TEAL_D = "#14b8a6", VIOLET = "#a78bfa", AMBER = "#fbbf24", INK = "#e6ebf5", MUTED = "#8f9bb3";

function fonts() {
  const cs = getComputedStyle(document.body);
  const sans = cs.getPropertyValue("--font-geist").trim() || "system-ui, sans-serif";
  const mono = cs.getPropertyValue("--font-jetbrains").trim() || "ui-monospace, monospace";
  return { sans, mono };
}

export type Screen = { tex: CanvasTexture; material: MeshBasicMaterial; draw: (...a: never[]) => void };

/** Screens render at 2× their logical size (crisp text up close); drawing code stays in logical px. */
function canvas(w: number, h: number, glow = 1.25) {
  const c = document.createElement("canvas");
  c.width = w * 2;
  c.height = h * 2;
  const ctx = c.getContext("2d")!;
  ctx.scale(2, 2);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 16;
  const material = new MeshBasicMaterial({ map: tex, toneMapped: false, color: new Color(glow, glow, glow) });
  return { c, ctx, tex, material };
}

function bg(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#06221f");
  g.addColorStop(1, "#020c0b");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
}

// ───────────────────────── hero terminal ─────────────────────────
const TERM: { prompt?: boolean; text: string; color?: string }[] = [
  { prompt: true, text: "whoami" },
  { text: "Aryan Mankame", color: INK },
  { text: "Software Development Engineer · Deutsche Bank · Pune", color: MUTED },
  { prompt: true, text: "ls ~/projects" },
  { text: "jobhunter/  logistics-engine/  mongo-bolt/", color: VIOLET },
  { text: "ehm-cervix/  fittrackme/", color: VIOLET },
  { prompt: true, text: "" },
];

export function terminalScreen() {
  const W = 1024, H = 576;
  const { ctx, tex, material } = canvas(W, H, 1.35);
  let chars = 0, last = -1, blink = 0;
  const total = TERM.reduce((n, l) => n + l.text.length + 6, 0);

  const draw = (typed: number, caretOn: boolean) => {
    const { mono } = fonts();
    bg(ctx, W, H);
    ctx.font = `500 30px ${mono}`;
    ctx.textBaseline = "top";
    let budget = typed, y = 46;
    for (const line of TERM) {
      if (budget <= 0) break;
      const n = Math.min(line.text.length, budget);
      let x = 44;
      if (line.prompt) {
        ctx.fillStyle = TEAL;
        ctx.fillText("aryan@pune", x, y);
        x += ctx.measureText("aryan@pune").width;
        ctx.fillStyle = MUTED;
        ctx.fillText(":~$ ", x, y);
        x += ctx.measureText(":~$ ").width;
      }
      ctx.fillStyle = line.color ?? INK;
      const s = line.text.slice(0, n);
      ctx.fillText(s, x, y);
      x += ctx.measureText(s).width;
      budget -= line.text.length + 6;
      const isLast = budget <= 0 || line === TERM[TERM.length - 1];
      if (isLast && caretOn) {
        ctx.fillStyle = TEAL;
        ctx.fillRect(x + 4, y + 2, 16, 30);
      }
      y += 64;
    }
    tex.needsUpdate = true;
  };

  /** Call every frame. Types at ~28 chars/s, then blinks the caret. */
  const tick = (dt: number, instant = false) => {
    chars = instant ? total : Math.min(total, chars + dt * 28);
    blink += dt;
    const typed = Math.floor(chars);
    const caret = Math.floor(blink * 1.9) % 2 === 0;
    const key = typed * 2 + (caret ? 1 : 0);
    if (key !== last) {
      last = key;
      draw(typed, caret);
    }
  };
  return { tex, material, tick };
}

// ───────────────────────── bank outage counter ─────────────────────────
export function counterScreen() {
  const W = 1024, H = 360;
  const { ctx, tex, material } = canvas(W, H, 1.3);
  const draw = (after: boolean) => {
    const { sans, mono } = fonts();
    bg(ctx, W, H);
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = MUTED;
    ctx.font = `600 30px ${mono}`;
    ctx.fillText("OUTAGE RECOVERY", 48, 70);
    ctx.textAlign = "right";
    ctx.fillText(after ? "1 SHARED SERVICE" : "5 SERVICES", W - 48, 70);
    ctx.textAlign = "left";
    ctx.font = `700 170px ${sans}`;
    ctx.fillStyle = after ? TEAL : AMBER;
    ctx.fillText(after ? "<1 min" : "30 min", 44, 270);
    ctx.fillStyle = after ? TEAL_D : "#b45309";
    ctx.fillRect(48, 310, after ? 40 : W - 96, 12);
    tex.needsUpdate = true;
  };
  return { tex, material, draw };
}

// ───────────────────────── query billboard ─────────────────────────
export function billboardScreen() {
  const W = 1024, H = 500;
  const { ctx, tex, material } = canvas(W, H, 1.25);
  const bars = Array.from({ length: 28 }, (_, i) => 0.55 + 0.35 * Math.sin(i * 0.7));
  const draw = (time: number) => {
    const { sans, mono } = fonts();
    bg(ctx, W, H);
    ctx.fillStyle = MUTED;
    ctx.font = `600 28px ${mono}`;
    ctx.fillText("HOUSTON DASHBOARD  ·  DQL", 48, 64);
    ctx.fillStyle = INK;
    ctx.font = `700 132px ${sans}`;
    ctx.fillText("100k+", 44, 200);
    ctx.fillStyle = TEAL;
    ctx.font = `500 40px ${sans}`;
    ctx.fillText("records / sec", 450, 196);
    const bw = (W - 96) / bars.length;
    for (let i = 0; i < bars.length; i++) {
      const v = Math.min(1, Math.max(0.1, bars[i] + 0.18 * Math.sin(time * 2.2 + i * 0.9)));
      ctx.fillStyle = i % 3 === 0 ? VIOLET : TEAL_D;
      ctx.fillRect(48 + i * bw, 430 - v * 170, bw - 8, v * 170);
    }
    ctx.fillStyle = MUTED;
    ctx.font = `500 24px ${mono}`;
    ctx.fillText("HDFS · Oracle · PostgreSQL", 48, 470);
    tex.needsUpdate = true;
  };
  return { tex, material, draw };
}

export function signScreen(text: string) {
  const W = 512, H = 152;
  const { ctx, tex, material } = canvas(W, H, 1.2);
  const { mono } = fonts();
  bg(ctx, W, H);
  ctx.fillStyle = TEAL;
  ctx.font = `600 58px ${mono}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, W / 2, H / 2 + 4);
  tex.needsUpdate = true;
  return { tex, material };
}

// ───────────────────────── JobHunter latency gauge ─────────────────────────
/** Dial angle (radians, clockwise from up) for a latency in seconds on a 0–30 s scale. */
export const gaugeAngle = (s: number) => ((-100 + (s / 30) * 200) * Math.PI) / 180;

export function gaugeScreen() {
  const W = 512, H = 512;
  const { ctx, tex, material } = canvas(W, H, 1.2);
  const { sans, mono } = fonts();
  const cx = W / 2, cy = H / 2 + 30, R = 190;
  const pt = (a: number, r: number) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r] as const;
  ctx.fillStyle = "#03110f";
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2);
  ctx.fill();
  // arc track + good zone (< 3 s) + old latency marker (26 s)
  const arc = (a0: number, a1: number, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, R, a0 - Math.PI / 2, a1 - Math.PI / 2);
    ctx.stroke();
  };
  arc(gaugeAngle(0), gaugeAngle(30), "#1f2b4a", 16);
  arc(gaugeAngle(0), gaugeAngle(3), TEAL, 16);
  arc(gaugeAngle(24.5), gaugeAngle(27.5), AMBER, 16);
  ctx.strokeStyle = MUTED;
  ctx.lineWidth = 3;
  for (let s = 0; s <= 30; s += 5) {
    const [x0, y0] = pt(gaugeAngle(s), R - 26), [x1, y1] = pt(gaugeAngle(s), R - 44);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 40px ${sans}`;
  ctx.fillStyle = TEAL;
  const [gx, gy] = pt(gaugeAngle(2), R - 82);
  ctx.fillText("<3s", gx + 6, gy);
  ctx.fillStyle = AMBER;
  const [ax, ay] = pt(gaugeAngle(26), R - 82);
  ctx.fillText("26s", ax - 4, ay);
  ctx.fillStyle = MUTED;
  ctx.font = `600 24px ${mono}`;
  ctx.fillText("API LATENCY", cx, cy + 92);
  ctx.fillText("JOBHUNTER", cx, cy + 124);
  tex.needsUpdate = true;
  return { tex, material };
}

// ───────────────────────── FitTrackMe scoreboard + lab screen ─────────────────────────
const SCORES = [
  { v: 99, l: "PERF" },
  { v: 94, l: "A11Y" },
  { v: 100, l: "BEST PR." },
  { v: 100, l: "SEO" },
];

export function scoreboardScreen() {
  const W = 1024, H = 380;
  const { ctx, tex, material } = canvas(W, H, 1.25);
  const draw = (p: number) => {
    const { sans, mono } = fonts();
    bg(ctx, W, H);
    ctx.fillStyle = MUTED;
    ctx.font = `600 26px ${mono}`;
    ctx.textAlign = "left";
    ctx.fillText("FITTRACKME  ·  LIGHTHOUSE", 40, 52);
    SCORES.forEach((s, i) => {
      const cx = 140 + i * 248, cy = 210, r = 82;
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#1f2b4a";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = s.v >= 95 ? TEAL : AMBER;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * s.v * p) / 100);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 64px ${sans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(Math.round(s.v * p)), cx, cy + 4);
      ctx.fillStyle = MUTED;
      ctx.font = `600 22px ${mono}`;
      ctx.fillText(s.l, cx, cy + r + 40);
    });
    tex.needsUpdate = true;
  };
  return { tex, material, draw };
}

export function labScreen() {
  const W = 1024, H = 215;
  const { ctx, tex, material } = canvas(W, H, 1.25);
  const { sans, mono } = fonts();
  bg(ctx, W, H);
  ctx.fillStyle = MUTED;
  ctx.font = `600 30px ${mono}`;
  ctx.fillText("EHM-CERVIX · SIPaKMeD", 40, 70);
  ctx.fillStyle = INK;
  ctx.font = `700 96px ${sans}`;
  ctx.fillText("95.10%", 36, 180);
  ctx.fillStyle = VIOLET;
  ctx.font = `500 38px ${sans}`;
  ctx.fillText("accuracy · 3 hybrid CNNs", 420, 172);
  tex.needsUpdate = true;
  return { tex, material };
}
