"use client";

import { useEffect, useState } from "react";
import { getGraph, getPlayground, randomRoute, resetPlayground, subscribePlayground, type PlaygroundState } from "@/lib/three/playground";

/** HTML side of the Dijkstra playground: live numbers + keyboard-accessible controls. */
export function PlaygroundHud() {
  const [s, setS] = useState<PlaygroundState>(getPlayground);
  const [size, setSize] = useState<number | null>(null);
  useEffect(() => {
    setSize(getGraph().size);
    return subscribePlayground(setS);
  }, []);

  const status =
    s.start === null
      ? "Click or tap any intersection on the map to set a start."
      : s.end === null
        ? "Now pick a destination."
        : s.path.length
          ? `Shortest route: ${s.path.length - 1} road segments.`
          : "No route between those intersections.";

  const btn = "inline-flex h-9 items-center rounded-full border border-line px-4 text-[13px] text-ink transition-colors hover:border-teal/60 hover:text-teal";

  return (
    <div className="mt-6 rounded-xl border border-line bg-white/[0.02] p-4">
      <p className="text-sm text-muted" aria-live="polite">{status}</p>
      <dl className="tnum mt-4 grid grid-cols-3 gap-2 font-mono text-[11px] text-faint">
        <div>
          <dt>nodes visited</dt>
          <dd className="mt-1 text-base text-ink">{s.end !== null ? `${s.visited.length}` : "—"}<span className="text-xs text-faint">{size ? ` / ${size}` : ""}</span></dd>
        </div>
        <div>
          <dt>path cost</dt>
          <dd className="mt-1 text-base text-ink">{s.cost !== null && Number.isFinite(s.cost) ? s.cost.toFixed(1) : "—"}</dd>
        </div>
        <div>
          <dt>time</dt>
          <dd className="mt-1 text-base text-ink">{s.ms !== null ? `${s.ms.toFixed(2)} ms` : "—"}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={randomRoute}>Random route</button>
        <button type="button" className={btn} onClick={resetPlayground}>Reset</button>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-faint">
        Real Dijkstra (binary heap) over a procedurally generated road graph, running in your browser. The engine itself is unit-tested in <span className="font-mono">lib/graph</span>.
      </p>
    </div>
  );
}
