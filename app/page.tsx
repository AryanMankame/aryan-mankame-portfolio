import { SceneGate } from "@/components/three/SceneGate";
import { Chapters } from "@/components/ui/Chapters";
import { CityNav } from "@/components/ui/CityNav";
import { Motion } from "@/components/ui/Motion";

/**
 * Runs before first paint — cheap checks only (no WebGL context creation here; that costs
 * hundreds of ms on weak devices and would block the text). Sends the visitor to the 2D page
 * on: explicit 2D preference, no WebGL support at all, low device memory, or
 * prefers-reduced-motion (unless they explicitly opted into 3D). SceneGate then verifies a
 * real WebGL context right after paint. `?force3d` bypasses all of it for testing.
 */
const GATE = `(function(){try{
if(location.search.indexOf('force3d')>-1)return;
var p=localStorage.getItem('pf-view-mode');
var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var mem=navigator.deviceMemory;
var gl=!!(window.WebGL2RenderingContext||window.WebGLRenderingContext);
if(p==='2d'||!gl||(mem&&mem<4)||(rm&&p!=='3d'))location.replace('/simple');
}catch(e){}})();`;

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: GATE }} />
      <a href="#hero" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-[#0b1120]">
        Skip to content
      </a>
      <Motion />
      <SceneGate />
      <CityNav />
      <main id="main" className="pointer-events-none relative z-10">
        <Chapters />
      </main>
    </>
  );
}
