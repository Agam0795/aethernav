export type {
  AccommodationOption,
  AccommodationTier,
  AlgorithmSpec,
  AttractionCategory,
  CostBreakdown,
  DataOrigin,
  DayPlan,
  FatigueRisk,
  JourneyRequest,
  LatLngPoint,
  NormalizedMetrics,
  PlannerResponse,
  PoiCandidate,
  RouteCategory,
  RoutePlanOption,
  RouteWeightConfig,
  ScheduleEvent,
  TravelMode,
} from '../../server/planner/types';

export type PlannerPageId =
  | 'home'
  | 'compare'
  | 'map'
  | 'attractions'
  | 'day-planner'
  | 'hotels'
  | 'budget'
  | 'saved';

export interface SavedPlannerTrip {
  id: string;
  label: string;
  savedAt: string;
  plan: import('../../server/planner/types').PlannerResponse;
  selectedRouteId: string;
}
