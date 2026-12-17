/**
 * Per-frame cinematic state written by the camera rig and read by the DOM overlay
 * (letterbox, flash, title card) and the post-processing effect (zoom blur, aberration).
 * Plain mutable object: no React re-renders on the hot path.
 */
export const fx = {
  active: false,
  bars: 0,
  flash: 0,
  blur: 0,
  title: -1,
  titleP: 0,
  /** Incremented on every hard cut so followers (drone) can snap instead of chasing. */
  cut: 0,
};
