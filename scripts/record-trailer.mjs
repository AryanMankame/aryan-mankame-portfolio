/**
 * Records a frame-perfect trailer of the live site (for social posts).
 *
 * The page's clock is frozen (Playwright clock API: Date, performance.now, rAF, timers), so every
 * frame advances exactly 1/60 s no matter how slow the render or screenshot is → perfectly smooth
 * 60 fps output. Frames → .playwright-mcp/frames/*.jpg, then encode with ffmpeg (see README).
 *
 *   node scripts/record-trailer.mjs [url]
 */
import { chromium } from "playwright-core";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const SITE = (process.argv[2] ?? "https://aryan-mankame-portfolio.vercel.app") + "/?force3d";
const OUT = new URL("../.playwright-mcp/frames/", import.meta.url).pathname;
const FPS = 60;

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) rmSync(OUT + f);

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
const p = await ctx.newPage();
const T0 = new Date("2025-12-17T20:00:00").getTime();
await p.clock.install({ time: T0 });
await p.goto(SITE);
await p.waitForLoadState("load");
// install() keeps time flowing; pauseAt() actually freezes it — from here on only runFor() advances time
await p.clock.pauseAt(T0 + 6000);
await p.addStyleTag({
  content: 'nav[aria-label="Chapters"]{display:none!important} header a[href="/simple"]{display:none!important} p[aria-live]{display:none!important}',
});
await p.evaluate(() => window.dispatchEvent(new Event("pointermove")));
await p.waitForTimeout(8000); // real time: scene chunk + GLBs + Draco workers + facade painting (clock frozen)
for (let k = 0; k < 3; k++) await p.clock.runFor(1000 / FPS); // mount + Ready → canvas fade-in (CSS, real time)
await p.waitForTimeout(1600);

await p.evaluate(() => {
  const secs = [...document.querySelectorAll("[data-chapter]")];
  window.__centers = secs.map((s) => { const r = s.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
  window.__setT = (t) => {
    const c = window.__centers, i = Math.min(Math.floor(t), c.length - 2), f = t - i;
    window.scrollTo(0, c[i] + (c[i + 1] - c[i]) * f - innerHeight / 2);
    window.dispatchEvent(new Event("scroll"));
  };
  const end = document.createElement("div");
  end.id = "__end";
  end.style.cssText = "position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;pointer-events:none;background:radial-gradient(60% 60% at 50% 50%,rgba(11,17,32,.45),rgba(11,17,32,.9));font-family:var(--font-geist),system-ui;color:#eef1f6;text-align:center";
  end.innerHTML =
    '<div style="font:500 13px var(--font-jetbrains),monospace;letter-spacing:.42em;color:#14b8a6">SYSTEMS CITY</div>' +
    '<div style="margin-top:14px;font-weight:700;font-size:64px;letter-spacing:-.04em;line-height:1">Aryan Mankame</div>' +
    '<div style="margin-top:12px;font-size:20px;color:#a3b0c9">Software Development Engineer · Deutsche Bank</div>' +
    '<div style="margin-top:26px;font:500 18px var(--font-jetbrains),monospace;color:#2dd4bf">aryan-mankame-portfolio.vercel.app</div>';
  document.body.appendChild(end);
  window.__fx = (hero, endO) => {
    document.querySelector("main").style.opacity = String(hero);
    document.querySelector("header").style.opacity = String(hero);
    document.getElementById("__end").style.opacity = String(endO);
  };
  window.scrollTo(0, 0);
});

// ── timeline: [seconds, tFrom, tTo]
const seg = [[3.6, 0, 0]];                             // intro dolly-out on the hero
const holds = [1.4, 1.2, 1.3, 2.9, 1.2, 1.4, 0];       // after landing on chapters 1..7 (Logistics: watch Dijkstra)
for (let i = 0; i < 7; i++) {
  seg.push([0.35, i, i + 0.2], [1.5, i + 0.2, i + 0.8], [0.35, i + 0.8, i + 1]);
  if (holds[i]) seg.push([holds[i], i + 1, i + 1]);
}
seg.push([4.2, 7, 7]);                                 // skyline + end card
const frames = [];
let time = 0;
for (const [d, a, b] of seg) {
  const n = Math.round(d * FPS);
  for (let k = 0; k < n; k++) {
    frames.push({ t: a + (b - a) * ((k + 1) / n), time });
    time += 1 / FPS;
  }
}
for (const f of frames) {
  f.hero = Math.max(0, 1 - Math.max(0, f.time - 3.7) / 0.45);
  f.end = Math.min(1, Math.max(0, (f.time - (time - 2.6)) / 0.8));
}

const t0 = Date.now();
for (let i = 0; i < frames.length; i++) {
  const f = frames[i];
  await p.evaluate(([t, h, e]) => { window.__setT(t); window.__fx(h, e); }, [f.t, f.hero, f.end]);
  await p.clock.runFor(1000 / FPS);
  await p.screenshot({ path: `${OUT}f${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 92 });
  if (i % 60 === 0) writeFileSync(OUT + "../progress.txt", `${i}/${frames.length} ${((Date.now() - t0) / (i + 1)).toFixed(0)}ms/frame\n`);
}
writeFileSync(OUT + "../progress.txt", `done ${frames.length} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
await browser.close();
