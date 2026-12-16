import { Graph, type Edge, type GraphNode } from "./graph";

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type RoadGraphOptions = {
  cols?: number;
  rows?: number;
  width?: number; // metres (x)
  depth?: number; // metres (z)
  seed?: number;
  /** Probability of keeping a grid street that isn't needed for connectivity. */
  extraStreet?: number;
  /** Probability of adding a diagonal shortcut in a cell. */
  diagonal?: number;
};

/**
 * Procedural city road network: a jittered grid of intersections.
 * 1. A randomised spanning tree (Kruskal over shuffled grid edges) guarantees connectivity.
 * 2. Remaining grid streets are kept with probability `extraStreet`; some diagonals are added.
 * 3. Edge weight = length × traffic factor (1–1.8), so shortest ≠ visually straightest.
 * Nodes are centred on the origin in the XZ plane.
 */
export function generateRoadGraph(o: RoadGraphOptions = {}): Graph {
  const { cols = 20, rows = 15, width = 66, depth = 44, seed = 42, extraStreet = 0.55, diagonal = 0.12 } = o;
  const r = rng(seed);
  const sx = width / (cols - 1), sz = depth / (rows - 1);
  const nodes: GraphNode[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const edge = i === 0 || j === 0 || i === cols - 1 || j === rows - 1;
      const jx = edge ? 0 : (r() - 0.5) * sx * 0.45;
      const jz = edge ? 0 : (r() - 0.5) * sz * 0.45;
      nodes.push({ id: j * cols + i, x: -width / 2 + i * sx + jx, z: -depth / 2 + j * sz + jz });
    }

  const id = (i: number, j: number) => j * cols + i;
  const candidates: [number, number][] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      if (i + 1 < cols) candidates.push([id(i, j), id(i + 1, j)]);
      if (j + 1 < rows) candidates.push([id(i, j), id(i, j + 1)]);
    }
  // Fisher–Yates shuffle
  for (let k = candidates.length - 1; k > 0; k--) {
    const m = Math.floor(r() * (k + 1));
    [candidates[k], candidates[m]] = [candidates[m], candidates[k]];
  }

  // Union-find for the spanning tree
  const parent = nodes.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));

  const len = (a: number, b: number) => Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
  const edges: Edge[] = [];
  const add = (a: number, b: number) => edges.push({ a, b, w: +(len(a, b) * (1 + r() * 0.8)).toFixed(3) });

  for (const [a, b] of candidates) {
    const ra = find(a), rb = find(b);
    if (ra !== rb) {
      parent[ra] = rb;
      add(a, b);
    } else if (r() < extraStreet) {
      add(a, b);
    }
  }
  for (let j = 0; j + 1 < rows; j++)
    for (let i = 0; i + 1 < cols; i++) {
      if (r() < diagonal) {
        if (r() < 0.5) add(id(i, j), id(i + 1, j + 1));
        else add(id(i + 1, j), id(i, j + 1));
      }
    }

  return new Graph(nodes, edges);
}
