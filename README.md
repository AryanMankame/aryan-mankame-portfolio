# Systems City — Aryan Mankame's portfolio

A scroll-driven, low-poly night city where each district is a chapter of my work, built so that a
recruiter gets everything in 10 seconds and an engineer finds something real to poke at in 60.

- **`/`** — the 3D city (React Three Fiber). All content is real HTML in the panels; the canvas is decorative.
- **`/simple`** — the 2D page: complete, fast, printable, and the automatic fallback.

```bash
npm install
npm run dev            # http://localhost:3000  (add ?force3d to bypass the 2D fallback checks)
npm test               # Vitest: Dijkstra + road-graph generator
npm run build && npm start
```

## Architecture

```
app/
  page.tsx               / — inline capability gate → HTML chapters + lazily-loaded 3D
  simple/page.tsx        /simple — the 2D view
  opengraph-image.tsx    OG card: Blender render + name overlay (static at build)
  sitemap.ts robots.ts icon.svg
content/profile.ts       ALL text content, typed. Single source for 2D, 3D panels, OG, metadata
components/ui/           SimpleView, Chapters (3D panels), CityNav, SkipToggle, Metric,
                         PlaygroundHud, Motion (progressive-enhancement micro-interactions)
components/three/        Scene, CameraRig, chapters (camera path), City (instanced kit),
                         Districts (per-district animation), Logistics (Dijkstra playground),
                         PacketFlow, Drone, Sky, Effects (bloom, lazy), screens (canvas textures)
lib/graph/               Graph, binary-heap Dijkstra, seeded road-graph generator + tests
lib/three/               scroll → camera coordinate mapper, playground store, env flags
blender/                 lowpoly.py helpers + build_*.py (every asset is code) + render_og.py + city.blend
public/models/           Draco-compressed GLBs        public/draco/  self-hosted decoder
scripts/optimize-assets.sh
```

### Loading strategy (text first, WebGL second)

1. **Before first paint**, a tiny inline script sends visitors to `/simple` if they saved a 2D
   preference, have no WebGL support, report < 4 GB device memory, or prefer reduced motion
   (unless they explicitly chose 3D). It only feature-detects — no context creation on the critical path.
2. The page is fully server-rendered HTML: name, title, employer, pitch and CTAs paint in < 1 s.
3. The 3D layer (`components/three/Scene`) downloads on the **first interaction** (pointer, scroll,
   touch, key) or after **~3.5 s idle**. A real WebGL context is verified first; failure → `/simple`.
   A React error boundary also falls back to `/simple` if WebGL dies at runtime.
4. The canvas fades in only after every GLB has loaded (one Suspense boundary).

### Scroll → film (the cinematic edit)

Every chapter transition is cut like a film sequence (`components/three/cinema.ts`, a pure function of
scroll): the camera **exits** the current district with an accelerating move (push through the window,
whip pan, crane up, push into the prism…), **hard-cuts** at the midpoint behind a flash + radial zoom blur
+ chromatic aberration (custom postprocessing `CinemaEffect`), then **enters** the next district from a
hero angle — low-angle tower shot, overhead crane drop, low tracking shot along the conveyor, vertigo drop
onto the Dijkstra grid, orbiting dolly, rising skyline pull-back — and settles ("slam then settle", with an
FOV punch and a touch of roll). 2.39:1 letterbox bars close in during each edit and a Marvel-style title
card ("THE QUERY ENGINE") slams in at the cut. The page opens with a dolly-out from a close-up of the
terminal. The rig snaps on cuts (no smear), and followers (drone) snap with it. Holds are perfectly
still and sharp; all lens effects are exactly zero there. Reduced motion: plain cuts, no flash/blur.

### Scroll → camera

I chose a ~40-line custom mapper over GSAP ScrollTrigger or drei `ScrollControls`. Each chapter is a
normal `<section data-chapter>`; the mapper measures section centres and produces a continuous
coordinate `t` (`t = i` when chapter *i* is centred). The camera rig reads `t` every frame (no React
re-renders) and plays the edit above, holding still for 20 % either side of each stop. Native scrolling, anchors, keyboard and screen readers all keep working, and
the page ships no animation library.

Two guarantees are computed, not hand-tuned:
- **Camera clearance** — filler buildings are rejected if they touch the flight path or any chapter's
  sightline, so no shot can be blocked whatever the stops are tuned to.
- **Framing** — `setViewOffset` pushes the subject right of the panel on desktop and above it on
  portrait screens; on narrow screens the camera also backs away from its target.

### The Dijkstra playground (Logistics District)

`lib/graph` builds a ~300-node road network (jittered grid → randomised Kruskal spanning tree for
guaranteed connectivity → extra streets + diagonals; weight = length × traffic factor) and runs a
binary-heap Dijkstra with early exit. The 3D map animates the frontier **in the exact order nodes were
settled**, then draws the shortest path and sends vans along it. Clicks/taps snap to the nearest
intersection (forgiving on touch); the HTML panel shows nodes visited / path cost / ms and offers a
keyboard-accessible "Random route".

Tests (16): heap ordering; known graphs; more-hops-but-cheaper; zero weights; source = target;
unreachable/isolated nodes; invalid input; **cross-check against Floyd–Warshall on 50 random graphs**;
generator determinism + connectivity; **average and worst-case < 16 ms** on the demo graph.

## Asset pipeline & budgets

Every asset is generated by Python in Blender (Blender MCP) — see `blender/build_*.py`. Flat-shaded
Principled BSDF materials from one palette; glows are emissive (`KHR_materials_emissive_strength`)
so the single bloom pass picks them up. Animated parts are separate named nodes with origins at
their pivots. Roads, the Dijkstra graph, packets and all screens are generated at runtime.

```bash
# in Blender: exec(open("blender/build_hero.py").read()) … build_districts.py, build_kit.py, then export
npm run assets:optimize     # Draco via gltf-transform; keeps names, UVs and authored geometry
```

Draco (not Meshopt) because Meshopt quantisation folds a dequantisation transform into each node,
which would move the pivots of the animated parts (gauge needle, keys, rotors).

| File | Contents | Triangles | Size | Budget |
|---|---|---:|---:|---|
| `hero.glb` | workstation room (2 monitors, lamp, rack, plant), beveled tower with facade | 1,910 | 24.7 KB | 8k |
| `bank.glb` | curtain-wall tower + mullion/corner fins + LED crown, louvred server hall, `Service_0..4`, `Service_Merged`, `Key_0..2`, `Counter_Screen` | 3,114 | 22.4 KB | 15k |
| `query.glb` | 3 bolted wells, flanged pipes, `Prism`, `Beams`, `Billboard_Screen`, `Sign_0..2` | 3,868 | 20.9 KB | 6k |
| `factory.glb` | corrugated sawtooth hall, roller conveyor, scanner arch + emitters, bins, gauge `Needle` | 1,818 | 17.2 KB | 12k |
| `mongo.glb` | beveled DB stack, cable ducts, vents, `Bolt`, `Ring` | 2,652 | 15.7 KB | 3k ⚠︎ |
| `labrow.glb` | EHM-Cervix lab (ribbed dome, microscope) + FitTrackMe glass gym + `Scoreboard_Screen` | 1,888 | 18.6 KB | 8k |
| `kit.glb` | 8 building types, street light, tree, car, van, `Drone` | 3,428 | 62.6 KB | 16.5k |
| **Total** | | **18,678** | **182 KB** | ≤ 3 MB, ≤ 800 KB each |

(⚠︎ Mongo-Bolt is over its own 3k line but the total is far under; the extra goes into 32-segment rings so
the cylinder reads round in close-up.)

**Facades are procedural.** Blender exports wall faces with UVs in metres; at load the site paints two
2048² canvas facades (punched-window office, curtain-wall glass) — frames, mullions, sky reflections,
lit rooms with ceiling strips and desk/people silhouettes, cool monitor-lit rooms, blinds — as albedo +
emissive + roughness maps (glass glossy, walls matte, so environment reflections land only on glass).
Instanced buildings read a per-instance UV offset in the shader, so every building lights differently.
Zero texture downloads.

**Cache busting.** Models are served `immutable`; `scripts/optimize-assets.sh` writes
`components/three/asset-manifest.ts` with content hashes (`kit.glb?v=…`) so updates always reach users.

Whole 3D payload (three.js + R3F + scene code + bloom + Draco decoder + models): **≈ 364 KB brotli**.
Rendered per frame (all passes incl. bloom, measured with `?debug`): **≈108k–114k triangles,
≈80–145 draw calls** (budget 150k): ~215 instanced buildings, ~160 street lights with additive light
pools, ~110 trees, 46 cars with head/tail lights, lane markings, sidewalks, parks.

Adaptive quality: drei `PerformanceMonitor` raises DPR to 2 on strong GPUs and drops DPR (and the
lazily-loaded bloom chunk) on weak ones; small screens / < 4 cores start without bloom.

## Results

Lighthouse 12, mobile preset (412 px, simulated slow 4G + 4× CPU), median of 3 runs:

| Page | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---|---|---|---|
| `/` | 97 | 100 | 100 | 100 | 0.9 s | 2.6 s | 0–10 ms | 0 |
| `/simple` | 98 | 100 | 100 | 100 | 0.8 s | 2.4 s | 0 ms | 0 |

Lighthouse doesn't interact, so it measures the text-first page; the 3D layer loads on interaction.
Measured separately: scene ready ~0.25 s after the first pointer move (local), no long tasks, 60 fps
while scrolling the whole city in headless Chrome on a software GPU. Please sanity-check fps on your
own mid-range laptop.

Fallbacks verified with Playwright: reduced motion, no WebGL, 2 GB device memory and a saved 2D
preference all land on `/simple`; reduced motion + explicit 3D opt-in stays on `/` with animations frozen.

## Privacy & content rules

- No analytics, no cookies, no third-party requests (fonts and Draco decoder are self-hosted).
- Phone number is never published; email only as a `mailto:` link.
- Every fact comes from `content/profile.ts`. Canvas-texture screens only render strings from it.

## Deployment

- Vercel project **aryan-mankame-portfolio** → https://aryan-mankame-portfolio.vercel.app (all routes static).
- Code lives on the `systems-city` branch of `github.com/AryanMankame/aryan-mankame-portfolio`;
  `main` still holds the previous site (deployed on Render). Production deploys go out with
  `vercel deploy --prod` from this branch. Don't connect Vercel's Git integration with `main` as the
  production branch, or a push to `main` would replace this site with the old one.

## Resume

`public/Aryan_Mankame_Resume.pdf` is a public copy: the phone number is truly redacted (removed from the
content stream, not covered) and the contact line points at this site. The original stays in `~/Documents`.

## TODO(aryan)

- [ ] Optional: custom domain (then update `profile.siteUrl` and the resume link).
- [ ] Optional: sound (off by default) was skipped to keep the payload lean.

## Trailer (for social posts)

`node scripts/record-trailer.mjs` records a frame-perfect 60 fps fly-through of the live site: the page
clock is frozen with Playwright's clock API and advanced exactly 1/60 s per captured frame, so the
output is smooth regardless of render speed. Encode:
`ffmpeg -framerate 60 -i .playwright-mcp/frames/f%05d.jpg -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart trailer.mp4`
