import { describe, expect, it } from "vitest";
import { MinHeap, dijkstra } from "./dijkstra";
import { generateRoadGraph, rng } from "./generate";
import { Graph, graphFromEdges } from "./graph";

/** Reference all-pairs shortest paths for cross-checking. */
function floydWarshall(n: number, edges: [number, number, number][]) {
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, w] of edges) {
    d[a][b] = Math.min(d[a][b], w);
    d[b][a] = Math.min(d[b][a], w);
  }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
  return d;
}

const pathCost = (g: Graph, path: number[]) => {
  let c = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const adj = g.adj[path[i]];
    let best = Infinity;
    for (let k = 0; k < adj.length; k += 2) if (adj[k] === path[i + 1]) best = Math.min(best, adj[k + 1]);
    c += best;
  }
  return c;
};

describe("MinHeap", () => {
  it("pops in ascending key order", () => {
    const h = new MinHeap();
    const keys = [5, 1, 9, 3, 3, 7, 0, 12, 2];
    keys.forEach((k, i) => h.push(i, k));
    const out: number[] = [];
    while (h.length) out.push(h.pop()![1]);
    expect(out).toEqual([...keys].sort((a, b) => a - b));
  });
});

describe("dijkstra — known graphs", () => {
  //    0 --1-- 1 --2-- 2
  //    |               |
  //    4 ------------- 1     (0-3: 4, 3-2: 1)
  //    3
  const g = graphFromEdges(4, [[0, 1, 1], [1, 2, 2], [0, 3, 4], [3, 2, 1]]);

  it("finds the cheaper of two routes", () => {
    const r = dijkstra(g, 0, 2);
    expect(r.path).toEqual([0, 1, 2]);
    expect(r.cost).toBe(3);
  });

  it("prefers more hops when they are cheaper", () => {
    // direct 0-2 edge of weight 10 vs 0-1-2 of weight 3
    const h = graphFromEdges(3, [[0, 2, 10], [0, 1, 1], [1, 2, 2]]);
    expect(dijkstra(h, 0, 2).path).toEqual([0, 1, 2]);
  });

  it("source === target is a zero-cost single-node path", () => {
    const r = dijkstra(g, 2, 2);
    expect(r.path).toEqual([2]);
    expect(r.cost).toBe(0);
  });

  it("is symmetric on an undirected graph", () => {
    expect(dijkstra(g, 2, 0).cost).toBe(dijkstra(g, 0, 2).cost);
  });

  it("handles zero-weight edges", () => {
    const h = graphFromEdges(3, [[0, 1, 0], [1, 2, 0]]);
    expect(dijkstra(h, 0, 2)).toMatchObject({ path: [0, 1, 2], cost: 0 });
  });
});

describe("dijkstra — unreachable nodes", () => {
  const g = graphFromEdges(5, [[0, 1, 1], [1, 2, 1], [3, 4, 1]]);

  it("returns an empty path and Infinity cost", () => {
    const r = dijkstra(g, 0, 4);
    expect(r.path).toEqual([]);
    expect(r.cost).toBe(Infinity);
  });

  it("explores only the reachable component", () => {
    expect(new Set(dijkstra(g, 0, 4).visited)).toEqual(new Set([0, 1, 2]));
  });

  it("isolated node with no edges", () => {
    const h = graphFromEdges(2, []);
    expect(dijkstra(h, 0, 1).cost).toBe(Infinity);
  });

  it("rejects out-of-range ids and negative weights", () => {
    expect(() => dijkstra(g, 0, 99)).toThrow(RangeError);
    expect(() => graphFromEdges(2, [[0, 1, -1]])).toThrow();
  });
});

describe("dijkstra — cross-checked against Floyd–Warshall", () => {
  it("matches optimal costs on 50 random graphs", () => {
    const r = rng(7);
    for (let t = 0; t < 50; t++) {
      const n = 4 + Math.floor(r() * 14);
      const edges: [number, number, number][] = [];
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (r() < 0.3) edges.push([a, b, Math.round(r() * 20)]);
      const g = graphFromEdges(n, edges);
      const ref = floydWarshall(n, edges);
      for (let s = 0; s < n; s++) {
        const tgt = Math.floor(r() * n);
        const res = dijkstra(g, s, tgt);
        expect(res.cost).toBeCloseTo(ref[s][tgt], 9);
        if (res.cost < Infinity) {
          expect(res.path[0]).toBe(s);
          expect(res.path.at(-1)).toBe(tgt);
          expect(pathCost(g, res.path)).toBeCloseTo(res.cost, 9);
        }
      }
    }
  });
});

describe("road graph generator", () => {
  const g = generateRoadGraph();

  it("is deterministic for a seed", () => {
    const h = generateRoadGraph();
    expect(h.edges).toEqual(g.edges);
  });

  it("has demo size (200–400 nodes) and is fully connected", () => {
    expect(g.size).toBeGreaterThanOrEqual(200);
    expect(g.size).toBeLessThanOrEqual(400);
    const far = dijkstra(g, 0, g.size - 1);
    expect(far.cost).toBeLessThan(Infinity);
    // BFS from 0 reaches everything
    const seen = new Uint8Array(g.size);
    const q = [0];
    seen[0] = 1;
    while (q.length) {
      const u = q.pop()!;
      for (let i = 0; i < g.adj[u].length; i += 2) {
        const v = g.adj[u][i];
        if (!seen[v]) {
          seen[v] = 1;
          q.push(v);
        }
      }
    }
    expect(seen.every(Boolean)).toBe(true);
  });

  it("nearest() snaps a point to the closest intersection", () => {
    const n = g.nodes[57];
    expect(g.nearest(n.x + 0.1, n.z - 0.1)).toBe(57);
  });
});

describe("performance", () => {
  it("runs corner-to-corner on the demo graph in under 16 ms (one frame)", () => {
    const g = generateRoadGraph();
    dijkstra(g, 0, g.size - 1); // warm-up (JIT)
    const runs = 50;
    const t0 = performance.now();
    for (let i = 0; i < runs; i++) dijkstra(g, i % 20, g.size - 1 - (i % 20));
    const avg = (performance.now() - t0) / runs;
    expect(avg).toBeLessThan(16);
  });

  it("worst single run stays under 16 ms", () => {
    const g = generateRoadGraph();
    let worst = 0;
    for (let i = 0; i < 30; i++) {
      const t0 = performance.now();
      dijkstra(g, i, g.size - 1 - i);
      worst = Math.max(worst, performance.now() - t0);
    }
    expect(worst).toBeLessThan(16);
  });
});
