import type { Graph } from "./graph";

/** Minimal binary min-heap keyed by priority (lazy deletion: stale entries are skipped on pop). */
export class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];

  get length() {
    return this.keys.length;
  }

  push(val: number, key: number) {
    const k = this.keys, v = this.vals;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }

  /** Returns [val, key] of the minimum, or undefined when empty. */
  pop(): [number, number] | undefined {
    const k = this.keys, v = this.vals;
    if (k.length === 0) return undefined;
    const topK = k[0], topV = v[0];
    const lastK = k.pop()!, lastV = v.pop()!;
    const n = k.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && k[r] < k[l] ? r : l;
        if (k[c] >= lastK) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = lastK;
      v[i] = lastV;
    }
    return [topV, topK];
  }
}

export type DijkstraResult = {
  /** Node ids from source to target inclusive; empty if unreachable. */
  path: number[];
  /** Total path weight; Infinity if unreachable. */
  cost: number;
  /** Nodes in the order they were settled (for animating the search frontier). */
  visited: number[];
};

/**
 * Single-pair Dijkstra with early exit when the target is settled.
 * O((V + E) log V) with a binary heap.
 */
export function dijkstra(g: Graph, source: number, target: number): DijkstraResult {
  const n = g.size;
  if (source < 0 || source >= n || target < 0 || target >= n) throw new RangeError("node out of range");

  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  const visited: number[] = [];
  const heap = new MinHeap();

  dist[source] = 0;
  heap.push(source, 0);

  while (heap.length) {
    const [u, d] = heap.pop()!;
    if (done[u] || d > dist[u]) continue; // stale entry
    done[u] = 1;
    visited.push(u);
    if (u === target) break;
    const adj = g.adj[u];
    for (let i = 0; i < adj.length; i += 2) {
      const v = adj[i];
      if (done[v]) continue;
      const nd = d + adj[i + 1];
      if (nd < dist[v]) {
        dist[v] = nd;
        prev[v] = u;
        heap.push(v, nd);
      }
    }
  }

  if (dist[target] === Infinity) return { path: [], cost: Infinity, visited };
  const path: number[] = [];
  for (let u = target; u !== -1; u = prev[u]) path.push(u);
  path.reverse();
  return { path, cost: dist[target], visited };
}
