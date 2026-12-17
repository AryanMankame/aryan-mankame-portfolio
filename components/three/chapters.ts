/**
 * Camera shots, one per scroll chapter. World units are metres, +Y up.
 * Each transition is edited like film: the camera EXITS chapter i (accelerating whip / push /
 * crane), hard-CUTS at the midpoint (masked by a flash), then ENTERS chapter i+1 from a hero
 * angle and settles ("slam then settle"). See components/three/cinema.ts.
 */
export type V3 = [number, number, number];
export type Pose = { cam: V3; target: V3; roll?: number };
export type Chapter = {
  id: string;
  label: string;
  /** Title card shown at the cut into this chapter. */
  kicker: string;
  title: string;
  cam: V3;
  target: V3;
  entry?: Pose;
  exit?: Pose;
  /** How much the camera may back away from its target on narrow screens (0 = never; default 1). */
  portraitPull?: number;
};

export const CHAPTERS: Chapter[] = [
  {
    id: "hero", label: "Workstation", kicker: "00", title: "SYSTEMS CITY",
    cam: [-0.5, 21.75, 112.8], target: [-0.75, 21.18, 100],
    exit: { cam: [0, 22.6, 99], target: [0, 19, 55] },                      // push out through the window
    portraitPull: 0,
  },
  {
    id: "bank", label: "Bank Tower", kicker: "01 — DEUTSCHE BANK", title: "THE BANK TOWER",
    cam: [-4, 50, 86], target: [-68, 31, 6],
    entry: { cam: [-38, 4, 40], target: [-68, 44, 6], roll: 0.06 },          // low-angle hero shot, crane up
    exit: { cam: [-2, 53, 79], target: [24, 28, 8], roll: -0.12 },            // whip pan right
  },
  {
    id: "query", label: "Query Engine", kicker: "02 — DQL", title: "THE QUERY ENGINE",
    cam: [2, 26, -6], target: [-28, 5, -46],
    entry: { cam: [-27, 72, -32], target: [-28, 0, -47] },                   // overhead crane drop
    exit: { cam: [-23, 11, -38], target: [-30, 9.6, -46] },                  // push into the prism
  },
  {
    id: "jobhunter", label: "JobHunter Factory", kicker: "03 — JOBHUNTER", title: "THE FACTORY",
    cam: [66, 25, -2], target: [32, 3, -40],
    entry: { cam: [8, 3.5, -27], target: [32, 2, -37], roll: -0.04 },        // low tracking shot along the belt
    exit: { cam: [62, 74, 12], target: [44, 0, -30] },                       // crane up fast
  },
  {
    id: "logistics", label: "Logistics District", kicker: "04 — INTERACTIVE", title: "LOGISTICS DISTRICT",
    cam: [76, 66, 86], target: [76, 0, 28],
    entry: { cam: [76, 185, 50], target: [76, 0, 31] },                      // vertigo drop from above
    exit: { cam: [82, 62, 78], target: [132, 20, -8], roll: 0.1 },           // whip toward the station
  },
  {
    id: "mongobolt", label: "Mongo-Bolt Station", kicker: "05 — OPEN SOURCE", title: "MONGO-BOLT",
    cam: [148, 15, 3], target: [125, 5, -25],
    entry: { cam: [100, 12, -2], target: [125, 6, -25] },                    // orbiting dolly
    exit: { cam: [134, 9, -11], target: [125, 6, -25] },                     // push in
  },
  {
    id: "labrow", label: "Lab Row", kicker: "06 — RESEARCH & PRODUCT", title: "LAB ROW",
    cam: [104, 38, 142], target: [121.5, 4, 86],
    entry: { cam: [150, 14, 122], target: [121.5, 6, 86], roll: 0.04 },      // lateral dolly
    exit: { cam: [92, 92, 196], target: [118, 0, 80] },                      // pull back fast
  },
  {
    id: "skyline", label: "Skyline", kicker: "07 — THE WHOLE CITY", title: "SKYLINE",
    cam: [10, 165, 235], target: [28, 0, 12],
    entry: { cam: [24, 46, 150], target: [30, 10, 24] },                     // epic rising pull-back
    portraitPull: 0.4,
  },
];

/** Close-up on the monitor; the page opens with a dolly-out from here to the hero shot. */
export const INTRO: Pose = { cam: [0, 21.43, 111.1], target: [0, 21.41, 109.3] };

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
