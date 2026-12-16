"use client";

import Link from "next/link";

export const MODE_KEY = "pf-view-mode"; // "2d" | "3d"

/** Persistent "Skip 3D → simple view" toggle. Visible from the first frame (server-rendered). */
export function SkipToggle({ current }: { current: "2d" | "3d" }) {
  const to2d = current === "3d";
  return (
    <Link
      href={to2d ? "/simple" : "/"}
      onClick={() => {
        try {
          localStorage.setItem(MODE_KEY, to2d ? "2d" : "3d");
        } catch {}
      }}
      className="no-print fixed right-4 top-1.5 z-50 rounded-full border border-white/15 bg-navy/80 px-4 py-2 text-xs font-medium text-ink backdrop-blur hover:border-teal/60"
    >
      {to2d ? "Skip 3D → simple view" : "View 3D city →"}
    </Link>
  );
}
