/**
 * Scroll-smoothness profiler: drives real Chrome (real GPU) through the site with mouse-wheel
 * scrolling like a visitor, and records every frame interval, long task and where they happen.
 *   node scripts/profile-scroll.mjs [url]
 */
import { chromium } from "playwright-core";

const SITE = (process.argv[2] ?? "https://aryan-mankame-portfolio.vercel.app") + "/?force3d&debug" + (process.argv[3] ? "&q=" + process.argv[3] : "");
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--window-size=1440,900"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const client = await ctx.newCDPSession(p);
await p.goto(SITE);
await p.mouse.move(700, 400);
await p.waitForFunction(() => window.__scene && window.__scene.triangles > 1000, null, { timeout: 60000 });
await p.waitForTimeout(9000); // past the quality-monitor warm-up

await p.evaluate(() => {
  window.__frames = [];
  window.__long = [];
  let last = performance.now();
  const tick = (now) => {
    window.__frames.push([now - last, window.scrollY, window.__scene?.level ?? -1, window.__scene?.dpr ?? 0]);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration), window.scrollY]))).observe({ type: "longtask" });
});

await client.send("Profiler.enable");
await client.send("Profiler.setSamplingInterval", { interval: 200 });
await client.send("Profiler.start");

// visitor-like wheel scrolling: notches of 100px, ~12 notches/s, pauses at each chapter
const H = await p.evaluate(() => document.body.scrollHeight - innerHeight);
let y = 0;
while (y < H) {
  for (let k = 0; k < 10 && y < H; k++) {
    await p.mouse.wheel(0, 100);
    y += 100;
    await p.waitForTimeout(80);
  }
  await p.waitForTimeout(500);
}
await p.waitForTimeout(1500);

const { profile } = await client.send("Profiler.stop");
const data = await p.evaluate(() => ({ frames: window.__frames, long: window.__long, centers: [...document.querySelectorAll("[data-chapter]")].map((s) => { const r = s.getBoundingClientRect(); return [s.id, Math.round(r.top + scrollY + r.height / 2)]; }) }));

// ── frame stats
const dts = data.frames.map((f) => f[0]).slice(2);
const sorted = [...dts].sort((a, b) => a - b);
const pct = (q) => sorted[Math.floor(sorted.length * q)].toFixed(1);
const over = (ms) => dts.filter((d) => d > ms).length;
const chapterAt = (sy) => {
  const c = data.centers;
  let best = c[0][0], bd = Infinity;
  for (const [id, cy] of c) { const d = Math.abs(cy - (sy + 430)); if (d < bd) { bd = d; best = id; } }
  return best;
};
console.log(`frames ${dts.length} | median ${pct(0.5)}ms p90 ${pct(0.9)}ms p99 ${pct(0.99)}ms max ${sorted.at(-1).toFixed(0)}ms | >20ms: ${over(20)} >33ms: ${over(33)} >50ms: ${over(50)}`);
console.log("quality level / dpr seen:", [...new Set(data.frames.map((f) => `${f[2]}@${f[3]}`))].join(", "));
const byCh = {};
data.frames.forEach(([dt, sy]) => { if (dt > 25) { const c = chapterAt(sy); byCh[c] = (byCh[c] ?? 0) + 1; } });
console.log("janky frames (>25ms) by chapter:", JSON.stringify(byCh));
console.log("long tasks:", data.long.length, data.long.slice(0, 12).map(([t, d, sy]) => `${d}ms@${chapterAt(sy)}`).join(" "));

// ── CPU profile: top self-time functions
const self = new Map();
const total = profile.samples.length;
const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
const counts = new Map();
for (const s of profile.samples) counts.set(s, (counts.get(s) ?? 0) + 1);
for (const [id, c] of counts) {
  const n = nodes.get(id);
  const key = `${n.callFrame.functionName || "(anon)"} ${(n.callFrame.url || "").split("/").pop()}:${n.callFrame.lineNumber}`;
  self.set(key, (self.get(key) ?? 0) + c);
}
console.log("top self-time:");
[...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).forEach(([k, c]) => console.log(`  ${((c / total) * 100).toFixed(1)}%  ${k}`));
await browser.close();
