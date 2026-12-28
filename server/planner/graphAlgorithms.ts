import { GraphEdge, PlannerGraph } from './types.js';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface PathResult {
  nodeIds: string[];
  edges: GraphEdge[];
  cost: number;
  expandedCount: number;
}

class MinHeap<T> {
  private items: { key: number; val: T }[] = [];

  get size(): number {
    return this.items.length;
  }

  push(key: number, val: T) {
    this.items.push({ key, val });
    this.bubbleUp(this.items.length - 1);
  }

  pop(): { key: number; val: T } | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  private bubbleUp(i: number) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.items[i].key >= this.items[p].key) break;
      [this.items[i], this.items[p]] = [this.items[p], this.items[i]];
      i = p;
    }
  }

  private sinkDown(i: number) {
    const n = this.items.length;
    while (true) {
      let best = i;
      const l = i * 2 + 1;
      const r = i * 2 + 2;
      if (l < n && this.items[l].key < this.items[best].key) best = l;
      if (r < n && this.items[r].key < this.items[best].key) best = r;
      if (best === i) break;
      [this.items[i], this.items[best]] = [this.items[best], this.items[i]];
      i = best;
    }
  }
}

export type WeightFn = (edge: GraphEdge) => number;

/**
 * Dijkstra's Algorithm — exact shortest path for non-negative edge weights.
 * Complexity: O((V + E) log V)
 */
export function dijkstra(
  graph: PlannerGraph,
  startId: string,
  endId: string,
  weightFn: WeightFn = (e) => e.durationMin,
  blockedNodes: Set<string> = new Set(),
  blockedEdges: Set<string> = new Set()
): PathResult | null {
  return runShortestPath(graph, startId, endId, weightFn, () => 0, blockedNodes, blockedEdges);
}

/**
 * A* Heuristic Search — goal-directed optimal path when heuristic is admissible.
 * Complexity: O((V + E) log V) worst case
 */
export function aStar(
  graph: PlannerGraph,
  startId: string,
  endId: string,
  weightFn: WeightFn = (e) => e.distanceKm,
  heuristicFn?: (nodeId: string, targetId: string) => number,
  blockedNodes: Set<string> = new Set(),
  blockedEdges: Set<string> = new Set()
): PathResult | null {
  const defaultHeuristic = (nodeId: string, targetId: string) => {
    const a = graph.nodes.get(nodeId);
    const b = graph.nodes.get(targetId);
    if (!a || !b) return 0;
    return haversineKm(a.lat, a.lng, b.lat, b.lng);
  };
  return runShortestPath(
    graph,
    startId,
    endId,
    weightFn,
    heuristicFn || defaultHeuristic,
    blockedNodes,
    blockedEdges
  );
}

function runShortestPath(
  graph: PlannerGraph,
  startId: string,
  endId: string,
  weightFn: WeightFn,
  heuristicFn: (nodeId: string, targetId: string) => number,
  blockedNodes: Set<string>,
  blockedEdges: Set<string>
): PathResult | null {
  if (!graph.nodes.has(startId) || !graph.nodes.has(endId)) return null;
  if (blockedNodes.has(startId) || blockedNodes.has(endId)) return null;

  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: GraphEdge }>();
  const visited = new Set<string>();
  const heap = new MinHeap<string>();

  dist.set(startId, 0);
  heap.push(heuristicFn(startId, endId), startId);
  let expandedCount = 0;

  while (heap.size > 0) {
    const current = heap.pop()!;
    const u = current.val;
    if (visited.has(u)) continue;
    visited.add(u);
    expandedCount++;

    if (u === endId) break;

    const uDist = dist.get(u)!;
    const neighbors = graph.adj.get(u) || [];
    for (const edge of neighbors) {
      const v = edge.to;
      if (blockedNodes.has(v)) continue;
      if (blockedEdges.has(`${u}->${v}`)) continue;
      const w = Math.max(0, weightFn(edge));
      const alt = uDist + w;
      if (alt < (dist.get(v) ?? Infinity)) {
        dist.set(v, alt);
        prev.set(v, { nodeId: u, edge });
        heap.push(alt + Math.max(0, heuristicFn(v, endId)), v);
      }
    }
  }

  if (!dist.has(endId)) return null;

  const nodeIds: string[] = [endId];
  const edges: GraphEdge[] = [];
  let cursor = endId;
  while (cursor !== startId) {
    const step = prev.get(cursor);
    if (!step) return null;
    edges.push(step.edge);
    nodeIds.push(step.nodeId);
    cursor = step.nodeId;
  }
  nodeIds.reverse();
  edges.reverse();

  return {
    nodeIds,
    edges,
    cost: dist.get(endId)!,
    expandedCount,
  };
}

export function edgeJaccardSimilarity(a: PathResult, b: PathResult): number {
  const setA = new Set(a.edges.map((e) => `${e.from}->${e.to}`));
  const setB = new Set(b.edges.map((e) => `${e.from}->${e.to}`));
  if (setA.size === 0 && setB.size === 0) return 1;
  let inter = 0;
  for (const k of setA) {
    if (setB.has(k)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 1 : inter / union;
}

/**
 * Yen's K-Shortest Loopless Paths Algorithm with corridor deduplication.
 * Complexity: O(K * V * (E + V log V))
 */
export function yenKShortestPaths(
  graph: PlannerGraph,
  startId: string,
  endId: string,
  k: number,
  weightFn: WeightFn = (e) => e.durationMin,
  maxSimilarity: number = 0.78
): PathResult[] {
  const shortest = dijkstra(graph, startId, endId, weightFn);
  if (!shortest) return [];

  const accepted: PathResult[] = [shortest];
  const candidates: PathResult[] = [];
  const candidateKeys = new Set<string>([shortest.nodeIds.join('>')]);

  for (let ki = 1; ki < Math.max(k * 3, 6); ki++) {
    const prevPath = accepted[accepted.length - 1];
    if (!prevPath) break;

    for (let i = 0; i < prevPath.nodeIds.length - 1; i++) {
      const spurNode = prevPath.nodeIds[i];
      const rootNodes = prevPath.nodeIds.slice(0, i + 1);
      const rootEdges = prevPath.edges.slice(0, i);

      const blockedEdges = new Set<string>();
      for (const p of accepted) {
        if (
          p.nodeIds.length > i &&
          p.nodeIds.slice(0, i + 1).join('>') === rootNodes.join('>')
        ) {
          const e = p.edges[i];
          if (e) blockedEdges.add(`${e.from}->${e.to}`);
        }
      }

      const blockedNodes = new Set<string>(rootNodes.slice(0, -1));
      const spurPath = dijkstra(graph, spurNode, endId, weightFn, blockedNodes, blockedEdges);
      if (!spurPath) continue;

      const fullNodeIds = [...rootNodes.slice(0, -1), ...spurPath.nodeIds];
      const fullKey = fullNodeIds.join('>');
      if (candidateKeys.has(fullKey)) continue;
      candidateKeys.add(fullKey);

      const fullEdges = [...rootEdges, ...spurPath.edges];
      const fullCost = fullEdges.reduce((sum, e) => sum + Math.max(0, weightFn(e)), 0);

      candidates.push({
        nodeIds: fullNodeIds,
        edges: fullEdges,
        cost: fullCost,
        expandedCount: spurPath.expandedCount,
      });
    }

    if (candidates.length === 0) break;
    candidates.sort((a, b) => a.cost - b.cost);

    let chosen: PathResult | undefined;
    while (candidates.length > 0) {
      const next = candidates.shift()!;
      const tooSimilar = accepted.some((acc) => edgeJaccardSimilarity(acc, next) >= maxSimilarity);
      if (!tooSimilar) {
        chosen = next;
        break;
      }
    }

    if (!chosen) break;
    accepted.push(chosen);
    if (accepted.length >= k) break;
  }

  return accepted;
}
