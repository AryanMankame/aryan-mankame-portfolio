/**
 * Shared scroll state between the HTML chapters and the R3F scene.
 * `t` is a continuous chapter coordinate: t = i exactly when chapter i's
 * section is centred in the viewport. The camera rig reads it every frame
 * (no React re-renders); UI subscribes to integer chapter changes.
 */
export const scrollState = { t: 0, chapter: 0 };

type Listener = (chapter: number) => void;
const listeners = new Set<Listener>();

export function onChapterChange(l: Listener) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

function setChapter(c: number) {
  if (c === scrollState.chapter) return;
  scrollState.chapter = c;
  listeners.forEach((l) => l(c));
}

/** Maps window scroll → scrollState.t using section centres. Returns a cleanup fn. */
export function startScrollMapper(sections: HTMLElement[]) {
  let centers: number[] = [];

  const measure = () => {
    centers = sections.map((s) => {
      const r = s.getBoundingClientRect();
      return r.top + window.scrollY + r.height / 2;
    });
    update();
  };

  const update = () => {
    const y = window.scrollY + window.innerHeight / 2;
    const n = centers.length;
    let t = 0;
    if (n === 0 || y <= centers[0]) t = 0;
    else if (y >= centers[n - 1]) t = n - 1;
    else {
      let i = 0;
      while (i < n - 2 && y >= centers[i + 1]) i++;
      t = i + (y - centers[i]) / (centers[i + 1] - centers[i]);
    }
    scrollState.t = t;
    setChapter(Math.round(t));
  };

  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  window.addEventListener("scroll", update, { passive: true });
  measure();

  return () => {
    ro.disconnect();
    window.removeEventListener("scroll", update);
  };
}
