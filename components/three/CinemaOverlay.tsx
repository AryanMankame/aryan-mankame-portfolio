"use client";

import { useEffect, useRef } from "react";
import { fx } from "@/lib/three/fx";
import { CHAPTERS } from "./chapters";

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
const smooth = (x: number) => {
  const c = Math.min(Math.max(x, 0), 1);
  return c * c * (3 - 2 * c);
};

/**
 * Film layer over the canvas (under the HTML panels): 2.39:1 letterbox bars, the cut flash,
 * a vignette and the chapter title card. Driven every frame from `fx` with transforms/opacity
 * only (compositor-friendly, no React re-renders). Decorative: aria-hidden.
 */
export function CinemaOverlay({ reduced }: { reduced: boolean }) {
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const vignette = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const kicker = useRef<HTMLParagraphElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const line = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let shown = -2;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!fx.active) return;
      const b = fx.bars;
      top.current!.style.transform = `scaleY(${b})`;
      bottom.current!.style.transform = `scaleY(${b})`;
      flash.current!.style.opacity = String(fx.flash * 0.78);
      vignette.current!.style.opacity = String(0.55 + b * 0.45);

      const t = fx.title;
      if (t !== shown) {
        shown = t;
        if (t >= 1) {
          kicker.current!.textContent = CHAPTERS[t].kicker;
          title.current!.textContent = CHAPTERS[t].title;
        }
      }
      if (t >= 1) {
        const p = fx.titleP;
        const op = Math.min(1, p / 0.1) * (1 - smooth((p - 0.6) / 0.38));
        card.current!.style.opacity = String(op);
        if (!reduced) {
          const k = easeOut(p / 0.55);
          card.current!.style.transform = `translate(-50%,-50%) scale(${1.16 - 0.16 * k})`;
          title.current!.style.letterSpacing = `${0.34 - 0.27 * k}em`;
          line.current!.style.transform = `scaleX(${k})`;
        }
      } else card.current!.style.opacity = "0";
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div ref={vignette} className="absolute inset-0 bg-[radial-gradient(120%_90%_at_60%_50%,transparent_55%,rgba(3,6,14,0.75)_100%)] opacity-0" />
      <div ref={flash} className="absolute inset-0 bg-[radial-gradient(80%_80%_at_60%_50%,#ffffff_0%,#bdf7ef_35%,#14b8a6_75%,transparent_100%)] opacity-0 mix-blend-screen" />
      {/* transforms are set inline only (Tailwind v4 scale/translate utilities use separate CSS properties that would stack) */}
      <div ref={top} className="absolute inset-x-0 top-0 h-[11vh] origin-top bg-black" style={{ transform: "scaleY(0)" }} />
      <div ref={bottom} className="absolute inset-x-0 bottom-0 h-[11vh] origin-bottom bg-black" style={{ transform: "scaleY(0)" }} />
      <div ref={card} className="absolute left-1/2 top-[31%] w-[94vw] text-center opacity-0 will-change-transform" style={{ transform: "translate(-50%,-50%)" }}>
        <p ref={kicker} className="font-mono text-[11px] uppercase tracking-[0.42em] text-teal md:text-[13px]" />
        <p ref={title} className="mt-4 text-[clamp(1.7rem,5.6vw,5.75rem)] md:whitespace-nowrap font-bold uppercase leading-none text-white [text-shadow:0_0_40px_rgba(20,184,166,0.35),0_4px_30px_rgba(0,0,0,0.6)]" />
        <div ref={line} className="mx-auto mt-6 h-px w-56 origin-center bg-gradient-to-r from-transparent via-teal to-transparent" style={{ transform: "scaleX(0)" }} />
      </div>
    </div>
  );
}
