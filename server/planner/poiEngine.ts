import { AttractionCategory, JourneyRequest, PoiCandidate } from './types.js';
import { haversineKm } from './graphAlgorithms.js';

/**
 * DBSCAN Spatial Clustering Algorithm.
 * Groups geographically close POIs into sightseeing clusters and marks outliers as -1 (noise).
 * Complexity: O(N^2) pairwise Haversine distance.
 */
export function dbscanCluster(
  points: Array<{ id: string; lat: number; lng: number }>,
  epsKm: number = 18,
  minPts: number = 2
): Map<string, number> {
  const labels = new Map<string, number>(); // -1 = noise, 0..C-1 = clusterId
  const visited = new Set<string>();
  let clusterId = 0;

  const regionQuery = (idx: number): number[] => {
    const p = points[idx];
    const neighbors: number[] = [];
    for (let j = 0; j < points.length; j++) {
      if (haversineKm(p.lat, p.lng, points[j].lat, points[j].lng) <= epsKm) {
        neighbors.push(j);
      }
    }
    return neighbors;
  };

  for (let i = 0; i < points.length; i++) {
    const id = points[i].id;
    if (visited.has(id)) continue;
    visited.add(id);

    const neighbors = regionQuery(i);
    if (neighbors.length < minPts) {
      labels.set(id, -1);
      continue;
    }

    const currentCluster = clusterId++;
    labels.set(id, currentCluster);

    const queue = [...neighbors];
    const inQueue = new Set(queue);
    while (queue.length > 0) {
      const nIdx = queue.shift()!;
      const nId = points[nIdx].id;
      if (!visited.has(nId)) {
        visited.add(nId);
        const nNeighbors = regionQuery(nIdx);
        if (nNeighbors.length >= minPts) {
          for (const nn of nNeighbors) {
            if (!inQueue.has(nn)) {
              inQueue.add(nn);
              queue.push(nn);
            }
          }
        }
      }
      if (!labels.has(nId) || labels.get(nId) === -1) {
        labels.set(nId, currentCluster);
      }
    }
  }

  return labels;
}

/**
 * Computes minimum distance from a POI to a route polyline and approximate progress km along the route.
 */
export function pointToPolylineDistance(
  lat: number,
  lng: number,
  polyline: [number, number][] // [lng, lat]
): { distanceKm: number; progressKm: number } {
  if (polyline.length === 0) return { distanceKm: 999, progressKm: 0 };
  let minDist = Infinity;
  let bestProgress = 0;
  let cumKm = 0;

  for (let i = 0; i < polyline.length; i++) {
    const [pLng, pLat] = polyline[i];
    if (i > 0) {
      cumKm += haversineKm(polyline[i - 1][1], polyline[i - 1][0], pLat, pLng);
    }
    const d = haversineKm(lat, lng, pLat, pLng);
    if (d < minDist) {
      minDist = d;
      bestProgress = cumKm;
    }
  }
  return { distanceKm: Math.round(minDist * 10) / 10, progressKm: Math.round(bestProgress * 10) / 10 };
}

export function scorePoiRelevance(
  poi: Omit<PoiCandidate, 'relevanceScore' | 'clusterId'>,
  request: JourneyRequest,
  routeBias: 'fastest' | 'sightseeing' | 'scenic' | 'budget'
): number {
  const maxDetour = request.maxDetourKm ?? 30;
  const detourPenalty = Math.min(1, poi.detourKm / Math.max(5, maxDetour));
  const proximityScore = (1 - detourPenalty) * 35;

  const ratingScore = ((poi.rating - 1) / 4) * 20;
  const popScore = (Math.min(100, poi.popularity) / 100) * 15;

  const interestMatch =
    request.preferredAttractions.length === 0 ||
    request.preferredAttractions.includes(poi.category)
      ? 20
      : 4;

  let routeBonus = 0;
  if (routeBias === 'scenic' && ['viewpoint', 'nature', 'waterfall_lake'].includes(poi.category)) {
    routeBonus = 10;
  } else if (routeBias === 'sightseeing' && ['monument', 'museum', 'attraction', 'temple'].includes(poi.category)) {
    routeBonus = 10;
  } else if (routeBias === 'budget' && poi.entryFee === 0) {
    routeBonus = 10;
  }

  // Slight fee penalty for tight budgets
  const feePenalty = request.travelers > 0 && poi.entryFee > 0 ? Math.min(8, (poi.entryFee * request.travelers) / Math.max(100, request.totalBudget) * 30) : 0;

  return Math.max(5, Math.min(100, Math.round(proximityScore + ratingScore + popScore + interestMatch + routeBonus - feePenalty)));
}

/**
 * Orienteering Problem (OP) Heuristic Solver (Greedy profit/time ratio + 1-for-1 swap local search).
 * Selects the highest-value feasible subset of POIs within available visiting time and detour limit.
 * Complexity: O(N^2 * iterations) heuristic.
 */
export function solveOrienteeringProblem(
  candidates: PoiCandidate[],
  availableMinutes: number,
  maxDetourKm: number = 30,
  maxStops: number = 8
): PoiCandidate[] {
  const feasible = candidates.filter(
    (c) => c.detourKm <= maxDetourKm && c.visitDurationMin + c.detourMin * 2 <= availableMinutes
  );
  if (feasible.length === 0 || availableMinutes <= 0) return [];

  const costOf = (p: PoiCandidate) => Math.max(15, p.visitDurationMin + p.detourMin * 2);

  // 1. Greedy insertion maximizing relevanceScore / timeCost
  const ranked = [...feasible].sort(
    (a, b) => b.relevanceScore / costOf(b) - a.relevanceScore / costOf(a)
  );

  const selected: PoiCandidate[] = [];
  let usedMin = 0;

  for (const poi of ranked) {
    if (selected.length >= maxStops) break;
    const c = costOf(poi);
    if (usedMin + c <= availableMinutes) {
      selected.push(poi);
      usedMin += c;
    }
  }

  // 2. Local search: 1-for-1 swap if an unselected POI yields higher total relevance within budget
  let improved = true;
  let guard = 0;
  while (improved && guard < 12) {
    improved = false;
    guard++;
    const selectedIds = new Set(selected.map((s) => s.id));
    for (let si = 0; si < selected.length; si++) {
      const out = selected[si];
      const outCost = costOf(out);
      for (const cand of feasible) {
        if (selectedIds.has(cand.id)) continue;
        const inCost = costOf(cand);
        if (cand.relevanceScore > out.relevanceScore && usedMin - outCost + inCost <= availableMinutes) {
          selectedIds.delete(out.id);
          selectedIds.add(cand.id);
          usedMin = usedMin - outCost + inCost;
          selected[si] = cand;
          improved = true;
          break;
        }
      }
      if (improved) break;
    }
  }

  // Return ordered forward along route progress to minimize backtracking
  return selected.sort((a, b) => a.routeProgressKm - b.routeProgressKm);
}

/**
 * Fetches live POIs from OpenStreetMap Overpass API within corridor bounding box.
 * Falls back gracefully to empty array when rate-limited or unreachable.
 */
export async function fetchOverpassAttractions(
  polyline: [number, number][],
  maxDetourKm: number = 30
): Promise<Array<{
  id: string;
  name: string;
  category: AttractionCategory;
  lat: number;
  lng: number;
  tags: Record<string, string>;
  verified: true;
}>> {
  if (polyline.length === 0) return [];
  let minLat = 90;
  let maxLat = -90;
  let minLng = 180;
  let maxLng = -180;
  for (const [lng, lat] of polyline) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }

  // Expand bbox moderately, capped to keep Overpass fast
  const padDeg = Math.min(0.45, Math.max(0.12, maxDetourKm / 111));
  const s = (minLat - padDeg).toFixed(4);
  const w = (minLng - padDeg).toFixed(4);
  const n = (maxLat + padDeg).toFixed(4);
  const e = (maxLng + padDeg).toFixed(4);

  const query = `[out:json][timeout:6];(
    node["tourism"~"attraction|museum|viewpoint|waterfall|gallery"](${s},${w},${n},${e});
    node["historic"~"monument|castle|fort|ruins|memorial|archaeological_site"](${s},${w},${n},${e});
    node["natural"~"waterfall|peak|lake|beach"](${s},${w},${n},${e});
    node["amenity"~"marketplace|place_of_worship"](${s},${w},${n},${e});
  );out 60;`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AetherNav-Planner/2.0 (contact@aethernav.app)',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as { elements?: any[] };
    const seen = new Set<string>();
    const out: Array<{
      id: string;
      name: string;
      category: AttractionCategory;
      lat: number;
      lng: number;
      tags: Record<string, string>;
      verified: true;
    }> = [];

    for (const el of data.elements || []) {
      const name = el.tags?.name;
      if (!name || typeof el.lat !== 'number' || typeof el.lon !== 'number') continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: `osm-${el.id}`,
        name,
        category: mapOsmCategory(el.tags || {}),
        lat: el.lat,
        lng: el.lon,
        tags: el.tags || {},
        verified: true,
      });
    }
    return out;
  } catch {
    return [];
  }
}

function mapOsmCategory(tags: Record<string, string>): AttractionCategory {
  if (tags.tourism === 'viewpoint' || tags.natural === 'peak') return 'viewpoint';
  if (tags.natural === 'waterfall' || tags.natural === 'lake' || tags.tourism === 'waterfall') return 'waterfall_lake';
  if (tags.natural === 'beach') return 'nature';
  if (tags.tourism === 'museum' || tags.tourism === 'gallery') return 'museum';
  if (tags.historic) return 'monument';
  if (tags.amenity === 'place_of_worship') return 'temple';
  if (tags.amenity === 'marketplace') return 'market';
  return 'attraction';
}
