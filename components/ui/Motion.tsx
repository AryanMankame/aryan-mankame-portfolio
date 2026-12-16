"use client";

import { useEffect } from "react";

const CHARS = "0123456789";

/** Terminal-style decode: digits scramble, then lock left→right into the real value. */
function decode(el: HTMLElement) {
  const final = el.dataset.decode ?? el.textContent ?? "";
  const total = 26; // frames (~430 ms at 60 fps)
  let f = 0;
  const tick = () => {
    f++;
    const locked = Math.floor((f / total) * final.length);
    el.textContent = [...final]
      .map((c, i) => (i < locked || !/\d/.test(c) ? c : CHARS[(Math.random() * 10) | 0]))
      .join("");
    if (f < total) requestAnimationFrame(tick);
    else el.textContent = final;
  };
  requestAnimationFrame(tick);
}

/**
 * One tiny client island that progressively enhances the server-rendered page:
 * scroll reveals, decode metrics, card spotlight, active-section nav.
 * Without JS (or with reduced motion) the page is fully static and complete.
 */
export function Motion() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: (() => void)[] = [];

    // 7 — active section in nav (runs even with reduced motion; it's not motion)
    const links = new Map<string, HTMLElement>();
    document.querySelectorAll<HTMLElement>(".nav-link").forEach((a) => links.set(a.getAttribute("href")!.slice(1), a));
    links.forEach((_, id) => {
      const h = document.getElementById(id);
      const sec = h?.closest("section");
      if (sec) {
        const proxy = new IntersectionObserver(
          (es) => es.forEach((e) => e.isIntersecting && links.forEach((a, k) => a.setAttribute("aria-current", String(k === id)))),
          { rootMargin: "-45% 0px -50% 0px" },
        );
        proxy.observe(sec);
        cleanups.push(() => proxy.disconnect());
      }
    });

    if (reduced) return () => cleanups.forEach((c) => c());

    // 4 — scroll reveals (+ 3 — decode when visible)
    const initiallyVisible = new Set(
      [...document.querySelectorAll("[data-decode-group]")].filter((el) => el.getBoundingClientRect().top < window.innerHeight),
    );
    document.documentElement.classList.add("motion");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.classList.add("in");
          // Numbers already on screen at load stay still (scrambling them would delay LCP).
          if (!initiallyVisible.has(el)) el.querySelectorAll<HTMLElement>("[data-decode]").forEach((d, i) => setTimeout(() => decode(d), i * 90));
          if (el.dataset.decode) decode(el);
          io.unobserve(el);
        }
      },
      { threshold: 0.15 },
    );
    document.querySelectorAll(".reveal, [data-decode-group]").forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());

    // 5 — spotlight follows the pointer (fine pointers only)
    if (matchMedia("(pointer: fine)").matches) {
      const onMove = (ev: PointerEvent) => {
        const card = (ev.target as HTMLElement).closest<HTMLElement>(".spot");
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${ev.clientX - r.left}px`);
        card.style.setProperty("--my", `${ev.clientY - r.top}px`);
      };
      document.addEventListener("pointermove", onMove, { passive: true });
      cleanups.push(() => document.removeEventListener("pointermove", onMove));
    }

    return () => cleanups.forEach((c) => c());
  }, []);

  return null;
}
