import { dijkstra } from "@/lib/graph/dijkstra";
import { generateRoadGraph } from "@/lib/graph/generate";
import type { Graph } from "@/lib/graph/graph";

/**
 * State for the Logistics-district Dijkstra playground, shared by the 3D map
 * (picks + animation) and the HTML HUD (numbers + keyboard controls).
 * The search itself runs here, on the main thread, timed with performance.now().
 */
export type PlaygroundState = {
  start: number | null;
  end: number | null;
  path: number[];
  visited: number[];
  cost: number | null;
  ms: number | null;
  runId: number;
};

let graph: Graph | null = null;
export const getGraph = () => (graph ??= generateRoadGraph());

let state: PlaygroundState = { start: null, end: null, path: [], visited: [], cost: null, ms: null, runId: 0 };
const listeners = new Set<(s: PlaygroundState) => void>();

export const getPlayground = () => state;
export function subscribePlayground(l: (s: PlaygroundState) => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
function set(p: Partial<PlaygroundState>) {
  state = { ...state, ...p, runId: state.runId + 1 };
  listeners.forEach((l) => l(state));
}

export function runRoute(start: number, end: number) {
  const g = getGraph();
  const t0 = performance.now();
  const r = dijkstra(g, start, end);
  const ms = performance.now() - t0;
  set({ start, end, path: r.path, visited: r.visited, cost: r.cost, ms });
}

/** Click/tap handler: first pick = start, second = destination (runs Dijkstra), third starts over. */
export function pickNode(node: number) {
  if (state.start === null || state.end !== null) set({ start: node, end: null, path: [], visited: [], cost: null, ms: null });
  else if (node !== state.start) runRoute(state.start, node);
}

/** Keyboard-accessible alternative to clicking: two random, reasonably distant intersections. */
export function randomRoute() {
  const g = getGraph();
  const rand = () => Math.floor(Math.random() * g.size);
  const a = rand();
  let b = rand(), tries = 0;
  while (tries++ < 50 && Math.hypot(g.nodes[a].x - g.nodes[b].x, g.nodes[a].z - g.nodes[b].z) < 35) b = rand();
  runRoute(a, b);
}

export function resetPlayground() {
  set({ start: null, end: null, path: [], visited: [], cost: null, ms: null });
}
