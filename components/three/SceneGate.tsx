"use client";

import { Component, type ComponentType, type ReactNode, useEffect, useState } from "react";
import { startScrollMapper } from "@/lib/three/scroll";
import { CinemaOverlay } from "./CinemaOverlay";

type SceneProps = { reduced: boolean; onReady: () => void };

/** If WebGL fails at runtime (context lost, driver crash) fall back to the 2D page. */
class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    window.location.replace("/simple");
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL() {
  if (window.location.search.includes("force3d")) return true;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/**
 * Loads the 3D scene only AFTER the HTML chapters are painted and the browser is idle,
 * so text is never blocked by WebGL. The canvas is decorative (aria-hidden): every
 * fact lives in the HTML panels.
 */
export function SceneGate() {
  const [Scene, setScene] = useState<ComponentType<SceneProps> | null>(null);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("[data-chapter]")];
    const stop = startScrollMapper(sections);
    setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches);

    // Text first, WebGL second: start loading the 3D on the first sign of a real visitor
    // (pointer/scroll/touch/key), or once the page has been idle for a few seconds.
    let cancelled = false, started = false;
    const EVENTS = ["pointermove", "pointerdown", "wheel", "touchstart", "keydown", "scroll"] as const;
    const load = () => {
      if (started || cancelled) return;
      started = true;
      EVENTS.forEach((e) => window.removeEventListener(e, load));
      // The inline gate only feature-detects; verify a real context before downloading the scene.
      if (!hasWebGL()) {
        window.location.replace("/simple");
        return;
      }
      import("./Scene").then((m) => {
        if (!cancelled) setScene(() => m.default);
      });
    };
    EVENTS.forEach((e) => window.addEventListener(e, load, { passive: true, once: true }));
    const timer = window.setTimeout(() => {
      if (window.requestIdleCallback) window.requestIdleCallback(load, { timeout: 1500 });
      else load();
    }, 3500);

    return () => {
      cancelled = true;
      stop();
      window.clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, load));
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      {/* Canvas is decorative for assistive tech; the playground has keyboard controls in its HTML panel. */}
      {/* Static dusk backdrop: what you see before (or instead of) WebGL */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_100%,#1b2547_0%,#0e1628_55%,#0b1120_100%)]" />
      <div className={`absolute inset-0 transition-opacity duration-[1200ms] ease-out ${ready ? "pointer-events-auto opacity-100" : "opacity-0"}`}>
        {Scene && (
          <WebGLBoundary>
            <Scene reduced={reduced} onReady={() => setReady(true)} />
          </WebGLBoundary>
        )}
      </div>
      {ready && <CinemaOverlay reduced={reduced} />}
    </div>
  );
}
