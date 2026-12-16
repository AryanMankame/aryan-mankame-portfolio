/**
 * Camera stops, one per scroll chapter. World units are metres, +Y up.
 * `via` adds intermediate waypoints on the way to the NEXT chapter
 * (e.g. flying out of the workstation window instead of through the monitor).
 */
export type V3 = [number, number, number];
export type Waypoint = { cam: V3; target: V3 };
/** `portraitPull`: how much the camera may back away from its target on narrow screens (0 = never; default 1). */
export type Chapter = { id: string; label: string; cam: V3; target: V3; via?: Waypoint[]; portraitPull?: number };

export const CHAPTERS: Chapter[] = [
  {
    id: "hero",
    label: "Workstation",
    cam: [0, 21.75, 114.1],
    target: [0, 20.95, 100],
    via: [{ cam: [0, 22.8, 104], target: [-25, 18, 70] }],
    portraitPull: 0, // inside the room: backing away would pass through the back wall
  },
  { id: "bank", label: "Bank Tower", cam: [-4, 50, 86], target: [-68, 31, 6] },
  { id: "query", label: "Query Engine", cam: [2, 26, -6], target: [-28, 5, -46] },
  { id: "jobhunter", label: "JobHunter Factory", cam: [66, 25, -2], target: [32, 3, -40] },
  { id: "logistics", label: "Logistics District", cam: [76, 66, 86], target: [76, 0, 28] },
  { id: "mongobolt", label: "Mongo-Bolt Station", cam: [148, 15, 3], target: [125, 5, -25] },
  { id: "labrow", label: "Lab Row", cam: [104, 38, 142], target: [121.5, 4, 86] },
  { id: "skyline", label: "Skyline", cam: [10, 165, 235], target: [28, 0, 12], portraitPull: 0.4 },
];

/** Flattened path + the path index at which each chapter sits. */
export function buildPath() {
  const cams: V3[] = [];
  const targets: V3[] = [];
  const chapterIndex: number[] = [];
  CHAPTERS.forEach((c) => {
    chapterIndex.push(cams.length);
    cams.push(c.cam);
    targets.push(c.target);
    c.via?.forEach((w) => {
      cams.push(w.cam);
      targets.push(w.target);
    });
  });
  return { cams, targets, chapterIndex };
}

/** District anchor positions, shared by greybox + (later) GLB placement. */
export const DISTRICTS = {
  hero: [0, 0, 113] as V3,
  bank: [-70, 0, 6] as V3,
  query: [-30, 0, -46] as V3,
  jobhunter: [30, 0, -44] as V3,
  logistics: { center: [76, 0, 30] as V3, size: [72, 50] as [number, number] },
  mongobolt: [125, 0, -25] as V3,
  /** Lab row origin = midpoint; EHM lab at x−11.5, FitTrackMe gym at x+11.5. */
  labrow: [121.5, 0, 86] as V3,
};
