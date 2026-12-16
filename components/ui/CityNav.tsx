"use client";

import { useEffect, useState } from "react";
import { CHAPTERS } from "@/components/three/chapters";
import { onChapterChange } from "@/lib/three/scroll";
import { SkipToggle } from "./SkipToggle";

/** Fixed top bar + chapter rail for the 3D view. Rail links are real anchors (keyboard + no-JS friendly). */
export function CityNav() {
  const [active, setActive] = useState(0);
  useEffect(() => onChapterChange(setActive), []);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-[#0b1120]/90 to-transparent">
        <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center justify-between gap-6 px-5 md:px-10">
          <a href="#hero" className="text-[15px] font-semibold tracking-tight text-ink">Aryan Mankame</a>
          <p aria-live="polite" className="hidden font-mono text-xs text-faint md:block">
            <span className="text-ink">{String(active).padStart(2, "0")}</span> / {String(CHAPTERS.length - 1).padStart(2, "0")}
            <span className="ml-3 text-muted">{CHAPTERS[active].label}</span>
          </p>
          <SkipToggle current="3d" />
        </div>
      </header>

      <nav aria-label="Chapters" className="fixed right-5 top-1/2 z-50 hidden -translate-y-1/2 md:block">
        <ol className="flex flex-col items-end gap-3">
          {CHAPTERS.map((c, i) => (
            <li key={c.id}>
              <a href={`#${c.id}`} className="group flex items-center gap-3 py-0.5" aria-current={i === active ? "step" : undefined}>
                <span className={`font-mono text-[11px] transition-opacity duration-300 ${i === active ? "text-ink opacity-100" : "text-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
                  {c.label}
                </span>
                <span className={`block h-px transition-all duration-300 ${i === active ? "w-8 bg-teal" : "w-4 bg-white/25 group-hover:w-6 group-hover:bg-white/60"}`} />
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
