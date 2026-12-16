/** Undirected weighted road graph in compact adjacency-list form. */
export type GraphNode = { id: number; x: number; z: number };
export type Edge = { a: number; b: number; w: number };

export class Graph {
  readonly nodes: GraphNode[];
  readonly edges: Edge[];
  /** adj[i] = flat list of [neighbour, weight, neighbour, weight, ...] */
  readonly adj: number[][];

  constructor(nodes: GraphNode[], edges: Edge[]) {
    this.nodes = nodes;
    this.edges = edges;
    this.adj = nodes.map(() => []);
    for (const e of edges) {
      if (e.w < 0) throw new Error("Dijkstra requires non-negative weights");
      this.adj[e.a].push(e.b, e.w);
      this.adj[e.b].push(e.a, e.w);
    }
  }

  get size() {
    return this.nodes.length;
  }

  /** Nearest node to a point (linear scan; ~300 nodes so this is ~µs). */
  nearest(x: number, z: number): number {
    let best = -1;
    let bd = Infinity;
    for (const n of this.nodes) {
      const d = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = n.id;
      }
    }
    return best;
  }
}

/** Build a graph from an edge list over `n` nodes (positions optional; used by tests). */
export function graphFromEdges(n: number, edges: [number, number, number][]) {
  const nodes = Array.from({ length: n }, (_, id) => ({ id, x: id, z: 0 }));
  return new Graph(nodes, edges.map(([a, b, w]) => ({ a, b, w })));
}
