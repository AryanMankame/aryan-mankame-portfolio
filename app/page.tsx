import { SceneGate } from "@/components/three/SceneGate";
import { Chapters } from "@/components/ui/Chapters";
import { CityNav } from "@/components/ui/CityNav";
import { Motion } from "@/components/ui/Motion";

/**
 * Runs before first paint. Sends the visitor to the 2D page when the 3D city
 * would be a bad experience: explicit 2D preference, no WebGL, low device memory,
 * or prefers-reduced-motion (unless they explicitly opted into 3D).
 * `?force3d` bypasses it for testing.
 */
const GATE = `(function(){try{
if(location.search.indexOf('force3d')>-1)return;
var p=localStorage.getItem('pf-view-mode');
var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var mem=navigator.deviceMemory;
var c=document.createElement('canvas');var gl=c.getContext('webgl2')||c.getContext('webgl');
if(gl){var x=gl.getExtension('WEBGL_lose_context');x&&x.loseContext();}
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
