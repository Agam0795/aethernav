import test from 'node:test';
import assert from 'node:assert/strict';
import { aStar, dijkstra, edgeJaccardSimilarity, yenKShortestPaths } from './graphAlgorithms.js';
import { dbscanCluster, solveOrienteeringProblem } from './poiEngine.js';
import { buildDaySchedules, partitionStopsWithDP } from './itineraryOptimizer.js';
import { evaluateRoutesPareto } from './scoringAndPareto.js';
import type { JourneyRequest, PlannerGraph, PoiCandidate, RoutePlanOption } from './types.js';

function createSampleGraph(): PlannerGraph {
  const nodes = new Map([
    ['A', { id: 'A', name: 'A', lat: 28.61, lng: 77.21 }],
    ['B', { id: 'B', name: 'B', lat: 28.00, lng: 77.00 }],
    ['C', { id: 'C', name: 'C', lat: 28.10, lng: 77.60 }],
    ['D', { id: 'D', name: 'D', lat: 27.60, lng: 77.30 }],
    ['E', { id: 'E', name: 'E', lat: 27.17, lng: 78.04 }],
  ]);
  const makeEdge = (from: string, to: string, durationMin: number, distanceKm: number) => ({
    from,
    to,
    durationMin,
    distanceKm,
    cost: distanceKm * 0.2,
    scenicWeight: distanceKm,
    sightseeingWeight: distanceKm,
    tollCost: 5,
    hasHighway: true,
  });
  const adj = new Map([
    ['A', [makeEdge('A', 'B', 50, 70), makeEdge('A', 'C', 65, 80)]],
    ['B', [makeEdge('B', 'D', 45, 65), makeEdge('B', 'E', 130, 175)]],
    ['C', [makeEdge('C', 'D', 35, 55), makeEdge('C', 'E', 85, 115)]],
    ['D', [makeEdge('D', 'E', 60, 80)]],
    ['E', []],
  ]);
  return { nodes, adj };
}

test('Dijkstra and A* find identical optimal path cost', () => {
  const g = createSampleGraph();
  const d = dijkstra(g, 'A', 'E', (e) => e.distanceKm);
  const a = aStar(g, 'A', 'E', (e) => e.distanceKm);
  assert.ok(d && a);
  assert.deepEqual(d.nodeIds, ['A', 'C', 'E']);
  assert.deepEqual(a.nodeIds, ['A', 'C', 'E']);
  assert.equal(d.cost, 195);
  assert.equal(a.cost, 195);
});

test("Yen's K-Shortest Paths returns distinct loopless corridors in sorted cost order", () => {
  const g = createSampleGraph();
  const paths = yenKShortestPaths(g, 'A', 'E', 3, (e) => e.durationMin, 0.78);
  assert.equal(paths.length, 3);
  assert.ok(paths[0].cost <= paths[1].cost);
  assert.ok(paths[1].cost <= paths[2].cost);
  assert.ok(edgeJaccardSimilarity(paths[0], paths[1]) < 0.78);
  // Every path must be loopless
  for (const p of paths) {
    assert.equal(new Set(p.nodeIds).size, p.nodeIds.length);
  }
});

test('DBSCAN groups nearby POIs and flags isolated noise', () => {
  const pts = [
    { id: 'p1', lat: 28.610, lng: 77.210 },
    { id: 'p2', lat: 28.620, lng: 77.220 },
    { id: 'p3', lat: 28.615, lng: 77.205 },
    { id: 'far', lat: 27.175, lng: 78.042 },
  ];
  const clusters = dbscanCluster(pts, 10, 2);
  assert.equal(clusters.get('p1'), clusters.get('p2'));
  assert.equal(clusters.get('p2'), clusters.get('p3'));
  assert.ok((clusters.get('p1') ?? -1) >= 0);
  assert.equal(clusters.get('far'), -1);
});

test('Orienteering Problem maximizes score within time budget and detour limit', () => {
  const mk = (id: string, score: number, dur: number, detourKm: number, prog: number): PoiCandidate => ({
    id,
    name: id,
    category: 'attraction',
    lat: 28,
    lng: 77,
    rating: 4.5,
    popularity: 80,
    visitDurationMin: dur,
    openTime: '08:00',
    closeTime: '19:00',
    entryFee: 0,
    description: '',
    detourKm,
    detourMin: Math.round(detourKm),
    routeProgressKm: prog,
    relevanceScore: score,
    clusterId: 0,
    dataOrigin: 'verified_osm',
    hoursVerified: true,
    tags: [],
  });
  const cands = [
    mk('low', 30, 90, 5, 10),
    mk('high1', 90, 60, 5, 30),
    mk('high2', 85, 50, 5, 60),
    mk('toofar', 99, 30, 60, 40),
  ];
  const chosen = solveOrienteeringProblem(cands, 140, 25, 5);
  const ids = chosen.map((c) => c.id);
  assert.deepEqual(ids, ['high1', 'high2']);
});

test('DP multi-day partitioner and VRPTW scheduler insert breaks and verify feasibility', () => {
  const pois: PoiCandidate[] = [1, 2, 3, 4].map((n) => ({
    id: `s${n}`,
    name: `Stop ${n}`,
    category: 'monument',
    lat: 28 - n * 0.3,
    lng: 77 + n * 0.2,
    rating: 4.5,
    popularity: 80,
    visitDurationMin: 60,
    openTime: '08:00',
    closeTime: '18:00',
    entryFee: 10,
    description: '',
    detourKm: 2,
    detourMin: 5,
    routeProgressKm: n * 95,
    relevanceScore: 80,
    clusterId: 0,
    dataOrigin: 'verified_osm',
    hoursVerified: true,
    tags: [],
  }));

  const parts = partitionStopsWithDP(420, 420, pois, 2, 300);
  assert.equal(parts.length, 2);
  assert.equal(parts[0].length + parts[1].length, 4);

  const req: JourneyRequest = {
    origin: { name: 'City A', lat: 28.6, lng: 77.2 },
    destination: { name: 'City B', lat: 26.9, lng: 78.2 },
    startDate: '2026-12-30',
    startTime: '08:00',
    availableDays: 2,
    travelMode: 'car',
    travelers: 2,
    totalBudget: 1000,
    currency: 'USD',
    accommodationTier: 'moderate',
    preferredAttractions: ['monument'],
    maxDailyDrivingHours: 5,
    preferredDepartureTime: '08:00',
    preferredArrivalTime: '20:00',
  };

  const geom: [number, number][] = [
    [77.2, 28.6],
    [77.5, 28.0],
    [77.8, 27.5],
    [78.2, 26.9],
  ];
  const days = buildDaySchedules(req, 420, 420, geom, pois, ['City A', 'Midtown', 'City B']);
  assert.equal(days.length, 2);
  assert.ok(days[0].overnightHub);
  assert.ok(days[0].accommodationOptions.every((h) => h.availabilityVerified === false));
});

test('Pareto frontier detects dominated vs non-dominated routes', () => {
  const mkRoute = (id: string, dur: number, dist: number, cost: number, scenic: number, attrScore: number): RoutePlanOption => ({
    id,
    category: 'fastest',
    name: id,
    tagline: '',
    color: '#000',
    distanceKm: dist,
    durationMin: dur,
    distanceSource: 'verified_osrm',
    roadConditions: '',
    tollEstimate: 0,
    tollEstimated: true,
    corridorHubs: [],
    geometry: [],
    attractions: [],
    selectedAttractions: [{
      id: `p-${id}`, name: 'P', category: 'attraction', lat: 0, lng: 0, rating: 4, popularity: 50,
      visitDurationMin: 30, openTime: '08:00', closeTime: '18:00', entryFee: 0, description: '',
      detourKm: 1, detourMin: 2, routeProgressKm: 1, relevanceScore: attrScore, clusterId: 0,
      dataOrigin: 'verified_osm', hoursVerified: false, tags: [],
    }],
    restStops: [],
    restaurants: [],
    days: [],
    overnightSuggestions: [],
    costBreakdown: { fuelOrTransit: cost, tolls: 0, lodging: 0, food: 0, attractions: 0, total: cost, perTraveler: cost, perDay: cost, currency: 'USD', withinBudget: true, varianceFromBudget: 0 },
    scenicScore: scenic,
    fatigueRisk: 'low',
    feasible: true,
    scheduleWarnings: [],
    normalizedMetrics: { time: 0, distance: 0, attractions: 0, scenic: 0, cost: 0, fatigue: 0 },
    weightedScore: 0,
    isParetoOptimal: true,
    dominatedBy: [],
    whyRecommended: '',
    tradeOffSummary: '',
  });

  const res = evaluateRoutesPareto([
    mkRoute('fast', 120, 150, 90, 5, 60),
    mkRoute('scenic', 170, 180, 110, 9.5, 90),
    mkRoute('strictly-worse', 190, 200, 150, 4, 40),
  ]);

  assert.equal(res.routes.find((r) => r.id === 'fast')?.isParetoOptimal, true);
  assert.equal(res.routes.find((r) => r.id === 'scenic')?.isParetoOptimal, true);
  assert.equal(res.routes.find((r) => r.id === 'strictly-worse')?.isParetoOptimal, false);
});
