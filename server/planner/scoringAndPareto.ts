import {
  FatigueRisk,
  NormalizedMetrics,
  RoutePlanOption,
  RouteWeightConfig,
} from './types.js';

export const DEFAULT_WEIGHTS: RouteWeightConfig = {
  time: 22,
  distance: 12,
  attractions: 22,
  scenic: 18,
  cost: 16,
  fatigue: 10,
};

function fatigueNumeric(risk: FatigueRisk): number {
  if (risk === 'low') return 1;
  if (risk === 'moderate') return 2;
  if (risk === 'elevated') return 3;
  return 4;
}

function normalizeMinBetter(values: number[], v: number): number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max - min < 1e-6) return 1;
  return Math.max(0, Math.min(1, 1 - (v - min) / (max - min)));
}

function normalizeMaxBetter(values: number[], v: number): number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max - min < 1e-6) return 1;
  return Math.max(0, Math.min(1, (v - min) / (max - min)));
}

/**
 * Pareto Multi-Objective Evaluation & Normalized Configurable Scoring.
 * Objectives (all higher = better after normalization):
 *   time, distance, attractions, scenic, cost, fatigue
 */
export function evaluateRoutesPareto(
  routes: RoutePlanOption[],
  weightsInput?: Partial<RouteWeightConfig>
): { routes: RoutePlanOption[]; recommendedRouteId: string; paretoFrontierIds: string[] } {
  if (routes.length === 0) {
    return { routes: [], recommendedRouteId: '', paretoFrontierIds: [] };
  }

  const w: RouteWeightConfig = { ...DEFAULT_WEIGHTS, ...(weightsInput || {}) };
  const weightSum = Math.max(1, w.time + w.distance + w.attractions + w.scenic + w.cost + w.fatigue);

  const times = routes.map((r) => r.durationMin);
  const dists = routes.map((r) => r.distanceKm);
  const attrScores = routes.map((r) =>
    r.selectedAttractions.reduce((s, p) => s + p.relevanceScore, 0)
  );
  const scenics = routes.map((r) => r.scenicScore);
  const costs = routes.map((r) => r.costBreakdown.total);
  const fatigues = routes.map((r) => fatigueNumeric(r.fatigueRisk));

  const enriched = routes.map((r, i) => {
    const norm: NormalizedMetrics = {
      time: Number(normalizeMinBetter(times, times[i]).toFixed(3)),
      distance: Number(normalizeMinBetter(dists, dists[i]).toFixed(3)),
      attractions: Number(normalizeMaxBetter(attrScores, attrScores[i]).toFixed(3)),
      scenic: Number(normalizeMaxBetter(scenics, scenics[i]).toFixed(3)),
      cost: Number(normalizeMinBetter(costs, costs[i]).toFixed(3)),
      fatigue: Number(normalizeMinBetter(fatigues, fatigues[i]).toFixed(3)),
    };

    const weightedScore = Math.round(
      ((norm.time * w.time +
        norm.distance * w.distance +
        norm.attractions * w.attractions +
        norm.scenic * w.scenic +
        norm.cost * w.cost +
        norm.fatigue * w.fatigue) /
        weightSum) *
        100
    );

    return {
      ...r,
      normalizedMetrics: norm,
      weightedScore,
      isParetoOptimal: true,
      dominatedBy: [] as string[],
    };
  });

  // Pareto Dominance Check across [time, distance, attractions, scenic, cost, fatigue]
  for (let i = 0; i < enriched.length; i++) {
    const a = enriched[i].normalizedMetrics;
    for (let j = 0; j < enriched.length; j++) {
      if (i === j) continue;
      const b = enriched[j].normalizedMetrics;
      const geAll =
        b.time >= a.time &&
        b.distance >= a.distance &&
        b.attractions >= a.attractions &&
        b.scenic >= a.scenic &&
        b.cost >= a.cost &&
        b.fatigue >= a.fatigue;
      const gtSome =
        b.time > a.time ||
        b.distance > a.distance ||
        b.attractions > a.attractions ||
        b.scenic > a.scenic ||
        b.cost > a.cost ||
        b.fatigue > a.fatigue;
      if (geAll && gtSome) {
        enriched[i].isParetoOptimal = false;
        enriched[i].dominatedBy.push(enriched[j].name);
      }
    }
  }

  // Generate transparent explanations
  const minTime = Math.min(...times);
  const minCost = Math.min(...costs);
  const maxAttr = Math.max(...enriched.map((r) => r.selectedAttractions.length));

  const finalRoutes = enriched.map((r) => {
    const timeDiff = Math.round(r.durationMin - minTime);
    const costDiff = Math.round(r.costBreakdown.total - minCost);
    let why = r.whyRecommended;
    if (!why) {
      if (r.category === 'fastest') {
        why = `Minimizes total driving time (${Math.round(r.durationMin)} min) with lower driver fatigue.`;
      } else if (r.category === 'sightseeing') {
        why = `Captures ${r.selectedAttractions.length} high-relevance stops curated via DBSCAN + Orienteering Problem.`;
      } else if (r.category === 'scenic') {
        why = `Scores highest on scenic viewpoints and natural landscapes (${r.scenicScore.toFixed(1)}/10).`;
      } else {
        why = `Minimizes estimated fuel, toll, and lodging spend (${r.costBreakdown.currency} ${r.costBreakdown.total.toLocaleString()}).`;
      }
    }

    const parts: string[] = [];
    parts.push(timeDiff === 0 ? 'Fastest option' : `+${timeDiff}m slower`);
    parts.push(costDiff === 0 ? 'lowest cost' : `+${r.costBreakdown.currency} ${costDiff.toLocaleString()} cost`);
    if (r.selectedAttractions.length === maxAttr && maxAttr > 0) parts.push('most stops');
    if (r.isParetoOptimal) parts.push('Pareto-optimal');

    return {
      ...r,
      whyRecommended: why,
      tradeOffSummary: parts.join(' · '),
    };
  });

  const sortedByScore = [...finalRoutes].sort((a, b) => b.weightedScore - a.weightedScore);
  const recommendedRouteId = sortedByScore[0].id;
  const paretoFrontierIds = finalRoutes.filter((r) => r.isParetoOptimal).map((r) => r.id);

  return { routes: finalRoutes, recommendedRouteId, paretoFrontierIds };
}
