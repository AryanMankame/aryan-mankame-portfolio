"use client";

import Link from "next/link";

export const MODE_KEY = "pf-view-mode"; // "2d" | "3d"

/** Persistent "Skip 3D → simple view" toggle. Server-rendered, so visible from the first frame. */
export function SkipToggle({ current, floating = false }: { current: "2d" | "3d"; floating?: boolean }) {
  const to2d = current === "3d";
  return (
    <Link
      href={to2d ? "/simple" : "/"}
      onClick={() => {
        try {
          localStorage.setItem(MODE_KEY, to2d ? "2d" : "3d");
        } catch {}
      }}
      className={`no-print shrink-0 whitespace-nowrap inline-flex h-9 items-center rounded-full border border-line px-4 text-[13px] text-muted transition-colors hover:border-white/25 hover:text-ink ${
        floating ? "fixed right-4 top-4 z-50" : ""
      }`}
    >
      {to2d ? "Skip 3D → simple view" : "View 3D city →"}
    </Link>
  );
}
