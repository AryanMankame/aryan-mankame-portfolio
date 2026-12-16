/** Runtime flags shared by scene components (set once by <Scene>). */
export const env = { reduced: false, quality: "high" as "high" | "low" };

export const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
export const smooth = (x: number) => x * x * (3 - 2 * x);
/** 0→1 as scroll coordinate t moves from a to b (smoothstepped). */
export const ramp = (t: number, a: number, b: number) => smooth(clamp01((t - a) / (b - a)));
