import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  Coordinates,
  LocationPoint,
  RouteResult,
  TransportMode,
  RoutePreferences,
  PlaceDiscoveryItem,
  PlaceCategory,
  TripPlan,
  MapStyleType,
  OfflineRegion,
  TravelPreferences,
  TouristSpot,
  RestStopSuggestion,
  RefuelStop,
  RouteRecommendation,
} from '../types/navigation';
import { DEFAULT_TRAVEL_PREFERENCES, calculateFuelPlan } from '../services/travelPlannerService';
import { calculateRoute } from '../services/routingService';
import { getCurrentUserPosition, POPULAR_LOCATIONS, reverseGeocode, watchUserPosition } from '../services/geocodingService';
import { getPlacesAlongRoute, fetchGoogleMapsGroundedPlaces } from '../services/placesService';
import { voiceNavigator } from '../services/audioNavigationService';
import { getDownloadedRegions } from '../services/offlineMapService';

interface NavigationContextType {
  // Map State
  currentLocation: Coordinates;
  setCurrentLocation: (coords: Coordinates) => void;
  mapCenter: Coordinates;
  mapZoom: number;
  mapPitch: number;
  mapBearing: number;
  mapStyle: MapStyleType;
  setMapCenter: (center: Coordinates) => void;
  setMapZoom: (zoom: number) => void;
  setMapPitch: (pitch: number) => void;
  setMapBearing: (bearing: number) => void;
  setMapStyle: (style: MapStyleType) => void;
  resetNorth: () => void;
  centerOnUser: () => void;
  userHeading: number | null;
  setUserHeading: (heading: number | null) => void;
  userSpeed: number | null;
  isFollowingUser: boolean;
  setIsFollowingUser: (following: boolean) => void;

  // Route State
  origin: LocationPoint | null;
  destination: LocationPoint | null;
  waypoints: LocationPoint[];
  allStops: LocationPoint[];
  setOrigin: (point: LocationPoint | null) => void;
  setDestination: (point: LocationPoint | null) => void;
  addWaypoint: (point: LocationPoint) => void;
  removeWaypoint: (id: string) => void;
  moveWaypoint: (index: number, direction: 'up' | 'down') => void;
  swapOriginDestination: () => void;
  clearRoute: () => void;

  // Routing controls
  transportMode: TransportMode;
  setTransportMode: (mode: TransportMode) => void;
  preferences: RoutePreferences;
  setPreferences: React.Dispatch<React.SetStateAction<RoutePreferences>>;
  activeRoute: RouteResult | null;
  alternativeRoutes: RouteResult[];
  selectedRouteIndex: number;
  selectRoute: (index: number) => void;
  isCalculatingRoute: boolean;
  calculateCurrentRoute: () => Promise<void>;

  // Places Discovery
  places: PlaceDiscoveryItem[];
  selectedCategory: PlaceCategory | null;
  setSelectedCategory: (cat: PlaceCategory | null) => void;
  selectedPlace: PlaceDiscoveryItem | null;
  setSelectedPlace: (place: PlaceDiscoveryItem | null) => void;
  addPlaceAsStop: (place: PlaceDiscoveryItem) => void;
  isSearchingPlaces: boolean;
  triggerGoogleMapsGrounding: (catQuery?: string) => Promise<void>;
  groundedSummary: string;

  // Turn-by-Turn Navigation Simulation
  isNavigating: boolean;
  startNavigation: () => void;
  startDirectNavigation: (route: RouteResult, orig: LocationPoint, dest: LocationPoint, stops?: LocationPoint[]) => void;
  stopNavigation: () => void;
  isSimulating: boolean;
  toggleSimulationPause: () => void;
  simulationStepIndex: number;
  simulationProgress: {
    coordinates: Coordinates;
    distanceRemainingMeters: number;
    durationRemainingSeconds: number;
    currentSpeedKmh: number;
    currentInstruction: string;
    nextInstruction?: string;
    maneuverType: string;
    heading: number;
  };

  // Trips & Saved
  savedPlaces: LocationPoint[];
  toggleSaveLocation: (loc: LocationPoint) => void;
  isLocationSaved: (id: string) => boolean;
  tripPlans: TripPlan[];
  saveTripPlan: (plan: TripPlan) => void;
  deleteTripPlan: (id: string) => void;
  loadTripIntoRoute: (plan: TripPlan) => void;

  // Modals & Panels
  activeModal: 'profile' | 'settings' | 'saved' | 'trips' | 'place-details' | 'share-route' | 'shortcuts' | null;
  setActiveModal: (modal: 'profile' | 'settings' | 'saved' | 'trips' | 'place-details' | 'share-route' | 'shortcuts' | null) => void;
  isRoutePanelOpen: boolean;
  setIsRoutePanelOpen: (open: boolean) => void;
  isPlacesPanelOpen: boolean;
  setIsPlacesPanelOpen: (open: boolean) => void;

  // Real-World Measurement Tool
  isMeasureToolActive: boolean;
  setIsMeasureToolActive: (active: boolean) => void;
  measurementPoints: Coordinates[];
  setMeasurementPoints: React.Dispatch<React.SetStateAction<Coordinates[]>>;
  clearMeasurement: () => void;

  // Quick City Jump & Teleportation
  isQuickCityBarOpen: boolean;
  setIsQuickCityBarOpen: (open: boolean) => void;
  teleportTarget: { coords: Coordinates; zoom?: number; timestamp: number } | null;
  teleportTo: (coords: Coordinates, zoom?: number) => void;

  // User Settings
  settings: {
    imperialUnits: boolean;
    voiceGuidance: boolean;
    show3DBuildings: boolean;
    highAccuracyGPS: boolean;
    vehicleType: 'ev' | 'gas' | 'hybrid' | 'bike';
  };
  updateSetting: <K extends keyof NavigationContextType['settings']>(key: K, val: NavigationContextType['settings'][K]) => void;

  // Offline Maps
  offlineMode: boolean;
  setOfflineMode: (offline: boolean) => void;
  downloadedRegions: OfflineRegion[];
  refreshDownloadedRegions: () => void;
  regionBoundsToHighlight: OfflineRegion['bounds'] | null;
  setRegionBoundsToHighlight: (bounds: OfflineRegion['bounds'] | null) => void;

  // Intelligent Travel Planning & Multi-Route Itinerary
  travelPreferences: TravelPreferences;
  setTravelPreferences: React.Dispatch<React.SetStateAction<TravelPreferences>>;
  updateTravelPreferences: (updates: Partial<TravelPreferences>) => void;
  activePlannerTab: 'overview' | 'itinerary' | 'tourist' | 'rest_stops' | 'fuel' | 'hotels' | 'comparison';
  setActivePlannerTab: (tab: 'overview' | 'itinerary' | 'tourist' | 'rest_stops' | 'fuel' | 'hotels' | 'comparison') => void;
  isTravelPlannerOpen: boolean;
  setIsTravelPlannerOpen: (open: boolean) => void;
  addTouristSpotAsStop: (spot: TouristSpot) => Promise<void>;
  addRestStopAsStop: (stop: RestStopSuggestion) => Promise<void>;
  addRefuelStationAsStop: (station: RefuelStop) => Promise<void>;
  acceptRecommendation: (rec: RouteRecommendation) => Promise<void>;
  dismissRecommendation: (recId: string) => void;
  dismissedRecIds: string[];
  selectedRefuelStationId: string | null;
  setSelectedRefuelStationId: (id: string | null) => void;
  showFuelMapOverlay: boolean;
  setShowFuelMapOverlay: (show: boolean) => void;

  // Map Location / Pointer Selection
  droppedPin: LocationPoint | null;
  setDroppedPin: (pin: LocationPoint | null) => void;
  isPointerSelectionMode: boolean;
  setIsPointerSelectionMode: (active: boolean) => void;
  pointerTargetField: 'origin' | 'destination' | 'waypoint' | null;
  setPointerTargetField: (field: 'origin' | 'destination' | 'waypoint' | null) => void;
  dropPinAtCoordinates: (coords: Coordinates) => Promise<LocationPoint>;
  confirmPointerLocation: (loc: LocationPoint) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Current user GPS coordinates (default India & global center: New Delhi)
  const [currentLocation, setCurrentLocation] = useState<Coordinates>([77.2090, 28.6139]);
  const [userHeading, setUserHeading] = useState<number | null>(null);
  const [userSpeed, setUserSpeed] = useState<number | null>(null);
  const [isFollowingUser, setIsFollowingUser] = useState<boolean>(true);
  const [mapCenter, setMapCenter] = useState<Coordinates>([77.2090, 28.6139]);
  const [mapZoom, setMapZoom] = useState<number>(13);
  const [mapPitch, setMapPitch] = useState<number>(0);
  const [mapBearing, setMapBearing] = useState<number>(0);
  const [mapStyle, setMapStyle] = useState<MapStyleType>('streets');

  // Route points
  const [origin, setOrigin] = useState<LocationPoint | null>(null);
  const [destination, setDestination] = useState<LocationPoint | null>(null);
  const [waypoints, setWaypoints] = useState<LocationPoint[]>([]);

  // Route modes and preferences
  const [transportMode, setTransportMode] = useState<TransportMode>('driving');
  const [preferences, setPreferences] = useState<RoutePreferences>({
    fastest: true,
    shortest: false,
    avoidTolls: false,
    avoidHighways: false,
    ecoFriendly: true,
  });

  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [alternativeRoutes, setAlternativeRoutes] = useState<RouteResult[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number>(0);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState<boolean>(false);

  // Places
  const [places, setPlaces] = useState<PlaceDiscoveryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<PlaceCategory | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceDiscoveryItem | null>(null);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState<boolean>(false);
  const [groundedSummary, setGroundedSummary] = useState<string>('');

  // Live Navigation & Simulation
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationStepIndex, setSimulationStepIndex] = useState<number>(0);
  const [simulationProgress, setSimulationProgress] = useState({
    coordinates: [77.2090, 28.6139] as Coordinates,
    distanceRemainingMeters: 0,
    durationRemainingSeconds: 0,
    currentSpeedKmh: 45,
    currentInstruction: 'Proceed to route',
    nextInstruction: undefined as string | undefined,
    maneuverType: 'straight',
    heading: 0,
  });

  // UI Panels & Modals
  const [activeModal, setActiveModal] = useState<'profile' | 'settings' | 'saved' | 'trips' | 'place-details' | 'share-route' | 'shortcuts' | null>(null);
  const [isRoutePanelOpen, setIsRoutePanelOpen] = useState<boolean>(true);
  const [isPlacesPanelOpen, setIsPlacesPanelOpen] = useState<boolean>(false);

  // Real-World Measurement Tool
  const [isMeasureToolActive, setIsMeasureToolActive] = useState<boolean>(false);
  const [measurementPoints, setMeasurementPoints] = useState<Coordinates[]>([]);
  const clearMeasurement = useCallback(() => {
    setMeasurementPoints([]);
  }, []);

  // Quick City Jump & Teleportation
  const [isQuickCityBarOpen, setIsQuickCityBarOpen] = useState<boolean>(false);
  const [teleportTarget, setTeleportTarget] = useState<{ coords: Coordinates; zoom?: number; timestamp: number } | null>(null);
  const teleportTo = useCallback((coords: Coordinates, zoom?: number) => {
    setMapCenter(coords);
    if (zoom) setMapZoom(zoom);
    setTeleportTarget({ coords, zoom: zoom ?? 13.5, timestamp: Date.now() });
  }, []);

  // Map Location / Pointer Selection
  const [droppedPin, setDroppedPin] = useState<LocationPoint | null>(null);
  const [isPointerSelectionMode, setIsPointerSelectionMode] = useState<boolean>(false);
  const [pointerTargetField, setPointerTargetField] = useState<'origin' | 'destination' | 'waypoint' | null>(null);

  const dropPinAtCoordinates = useCallback(async (coords: Coordinates): Promise<LocationPoint> => {
    try {
      const rev = await reverseGeocode(coords);
      const pinLoc: LocationPoint = {
        id: `pin-${Date.now()}`,
        name: rev.name || `Dropped Pin (${coords[1].toFixed(4)}, ${coords[0].toFixed(4)})`,
        address: rev.address || `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`,
        coordinates: coords,
        category: 'custom',
        isCustom: true,
      };
      setDroppedPin(pinLoc);
      return pinLoc;
    } catch (e) {
      const pinLoc: LocationPoint = {
        id: `pin-${Date.now()}`,
        name: `Dropped Pin (${coords[1].toFixed(4)}, ${coords[0].toFixed(4)})`,
        address: `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`,
        coordinates: coords,
        category: 'custom',
        isCustom: true,
      };
      setDroppedPin(pinLoc);
      return pinLoc;
    }
  }, []);

  const confirmPointerLocation = useCallback(
    (loc: LocationPoint) => {
      if (pointerTargetField === 'origin') {
        setOrigin(loc);
      } else if (pointerTargetField === 'destination') {
        setDestination(loc);
      } else if (pointerTargetField === 'waypoint') {
        setWaypoints((prev) => [...prev, loc]);
      } else {
        if (!origin) {
          setOrigin(loc);
        } else {
          setDestination(loc);
        }
      }
      setIsPointerSelectionMode(false);
      setPointerTargetField(null);
      setDroppedPin(null);
      setIsRoutePanelOpen(true);
    },
    [pointerTargetField, origin]
  );

  // Saved items & Trip Plans
  const [savedPlaces, setSavedPlaces] = useState<LocationPoint[]>([
    {
      id: 'saved-home',
      name: 'Home (Connaught Place Central)',
      address: 'Connaught Place, New Delhi, Delhi 110001, India',
      coordinates: [77.2194, 28.6318],
      category: 'saved',
      country: 'India',
      city: 'New Delhi',
    },
    {
      id: 'saved-work',
      name: 'Work (DLF CyberCity Hub)',
      address: 'DLF CyberCity, Sector 24, Gurugram, Haryana 122002, India',
      coordinates: [77.0888, 28.4950],
      category: 'saved',
      country: 'India',
      city: 'Gurugram',
    },
    {
      id: 'saved-fav',
      name: 'Gateway of India Waterfront',
      address: 'Apollo Bandar, Colaba, Mumbai, Maharashtra 400001, India',
      coordinates: [72.8347, 18.9220],
      category: 'saved',
      country: 'India',
      city: 'Mumbai',
    },
  ]);

  const [tripPlans, setTripPlans] = useState<TripPlan[]>([
    {
      id: 'trip-1',
      title: 'Delhi to Agra & Taj Mahal Heritage Route',
      description: 'Scenic highway journey along the Yamuna Expressway from Kartavya Path to the Taj Mahal and Mehtab Bagh.',
      stops: [
        POPULAR_LOCATIONS[0], // India Gate
        POPULAR_LOCATIONS[1], // Connaught Place
        POPULAR_LOCATIONS[6], // Taj Mahal
      ],
      totalDistanceKm: 215.4,
      totalDurationMin: 195,
      overnightStops: ['Agra'],
      breakStops: ['Mathura Milestone Plaza'],
      createdAt: '2026-10-10',
    },
    {
      id: 'trip-2',
      title: 'Mumbai Coastal & Western Ghats Expressway',
      description: 'Breathtaking expressway cruise from Gateway of India and Marine Drive to Lonavala and Pune.',
      stops: [
        POPULAR_LOCATIONS[11], // Gateway of India
        POPULAR_LOCATIONS[12], // Marine Drive
        POPULAR_LOCATIONS[16], // Pune Shaniwar Wada
      ],
      totalDistanceKm: 148.2,
      totalDurationMin: 165,
      overnightStops: ['Pune'],
      breakStops: ['Khalapur Food Mall'],
      createdAt: '2026-10-12',
    },
    {
      id: 'trip-3',
      title: 'Bengaluru Tech Corridor & Mysuru Palace',
      description: 'Modern Expressway run from Vidhana Soudha to the historic royal capital of Mysuru.',
      stops: [
        POPULAR_LOCATIONS[17], // Vidhana Soudha
        POPULAR_LOCATIONS[18], // MG Road
        POPULAR_LOCATIONS[20], // Mysore Palace
      ],
      totalDistanceKm: 142.0,
      totalDurationMin: 135,
      overnightStops: ['Mysuru'],
      breakStops: ['Ramanagara Highway Rest Hub'],
      createdAt: '2026-10-13',
    },
  ]);

  // Settings
  const [settings, setSettings] = useState({
    imperialUnits: false,
    voiceGuidance: true,
    show3DBuildings: true,
    highAccuracyGPS: true,
    vehicleType: 'ev' as 'ev' | 'gas' | 'hybrid' | 'bike',
  });

  const updateSetting = useCallback(<K extends keyof typeof settings>(key: K, val: (typeof settings)[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'voiceGuidance') {
        voiceNavigator.setEnabled(val as boolean);
      }
      return next;
    });
  }, []);

  // Offline Maps State
  const [offlineMode, setOfflineMode] = useState<boolean>(false);
  const [downloadedRegions, setDownloadedRegions] = useState<OfflineRegion[]>(() => {
    return getDownloadedRegions();
  });
  const [regionBoundsToHighlight, setRegionBoundsToHighlight] = useState<OfflineRegion['bounds'] | null>(null);

  const refreshDownloadedRegions = useCallback(() => {
    setDownloadedRegions(getDownloadedRegions());
  }, []);

  // Travel Preferences & Multi-Route Planning
  const [travelPreferences, setTravelPreferences] = useState<TravelPreferences>(() => {
    try {
      const saved = localStorage.getItem('aethernav_travel_preferences');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return DEFAULT_TRAVEL_PREFERENCES;
  });

  const [selectedRefuelStationId, setSelectedRefuelStationId] = useState<string | null>(null);
  const [showFuelMapOverlay, setShowFuelMapOverlay] = useState<boolean>(false);

  const updateTravelPreferences = useCallback((updates: Partial<TravelPreferences>) => {
    setTravelPreferences((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem('aethernav_travel_preferences', JSON.stringify(next));
      } catch (e) {}

      // Instantly update activeRoute and alternativeRoutes fuelPlan in memory for real-time responsiveness
      setActiveRoute((currRoute) => {
        if (!currRoute) return null;
        const distKm = currRoute.distanceMeters / 1000;
        const updatedFuelPlan = calculateFuelPlan(
          distKm,
          currRoute.geometry.coordinates,
          currRoute.citiesAlongRoute || [],
          next
        );
        return {
          ...currRoute,
          fuelPlan: updatedFuelPlan,
        };
      });

      setAlternativeRoutes((currAlts) =>
        currAlts.map((alt) => {
          const distKm = alt.distanceMeters / 1000;
          const updatedFuelPlan = calculateFuelPlan(
            distKm,
            alt.geometry.coordinates,
            alt.citiesAlongRoute || [],
            next
          );
          return {
            ...alt,
            fuelPlan: updatedFuelPlan,
          };
        })
      );

      return next;
    });
  }, []);

  const [activePlannerTab, setActivePlannerTab] = useState<'overview' | 'itinerary' | 'tourist' | 'rest_stops' | 'fuel' | 'hotels' | 'comparison'>('overview');
  const [isTravelPlannerOpen, setIsTravelPlannerOpen] = useState<boolean>(false);
  const [dismissedRecIds, setDismissedRecIds] = useState<string[]>([]);

  const handleSetIsPlacesPanelOpen = useCallback((open: boolean) => {
    setIsPlacesPanelOpen(open);
    if (open) setIsTravelPlannerOpen(false);
  }, []);

  const handleSetIsTravelPlannerOpen = useCallback((open: boolean) => {
    setIsTravelPlannerOpen(open);
    if (open) setIsPlacesPanelOpen(false);
  }, []);

  const addTouristSpotAsStop = useCallback(async (spot: TouristSpot) => {
    const newStop: LocationPoint = {
      id: `tourist-${spot.id}-${Date.now()}`,
      name: spot.name,
      address: `${spot.name}, ${spot.cityNearby || 'Nearby'}`,
      coordinates: spot.coordinates,
      category: 'attraction',
      isCustom: true,
    };
    setWaypoints((prev) => [...prev, newStop]);
  }, []);

  const addRestStopAsStop = useCallback(async (stop: RestStopSuggestion) => {
    const newStop: LocationPoint = {
      id: `rest-${stop.id}-${Date.now()}`,
      name: stop.name,
      address: `${stop.townOrArea} Highway Service Area`,
      coordinates: stop.coordinates,
      category: 'rest_area',
      isCustom: true,
    };
    setWaypoints((prev) => [...prev, newStop]);
  }, []);

  const addRefuelStationAsStop = useCallback(async (station: RefuelStop) => {
    const newStop: LocationPoint = {
      id: `fuel-${station.id}-${Date.now()}`,
      name: station.stationName,
      address: `${station.brand} Fuel Station at km ${station.atKm}`,
      coordinates: station.coordinates,
      category: 'gas_station',
      isCustom: true,
    };
    setWaypoints((prev) => [...prev, newStop]);
  }, []);

  const acceptRecommendation = useCallback(async (rec: RouteRecommendation) => {
    if (rec.type === 'tourist' && rec.data) {
      await addTouristSpotAsStop(rec.data);
    } else if (rec.type === 'rest_stop' && rec.data) {
      await addRestStopAsStop(rec.data);
    } else if (rec.type === 'fuel' && rec.data) {
      await addRefuelStationAsStop(rec.data);
    } else if (rec.type === 'overnight' && rec.data) {
      setActivePlannerTab('hotels');
      setIsTravelPlannerOpen(true);
    }
    setDismissedRecIds((prev) => [...prev, rec.id]);
  }, [addTouristSpotAsStop, addRestStopAsStop, addRefuelStationAsStop]);

  const dismissRecommendation = useCallback((recId: string) => {
    setDismissedRecIds((prev) => [...prev, recId]);
  }, []);

  // Compute all route stops in order: origin -> waypoints -> destination
  const allStops = useMemo(() => {
    const list: LocationPoint[] = [];
    if (origin) list.push(origin);
    list.push(...waypoints);
    if (destination) list.push(destination);
    return list;
  }, [origin, waypoints, destination]);

  // Initial user position request & continuous tracking
  useEffect(() => {
    let unmounted = false;

    getCurrentUserPosition().then((coords) => {
      if (unmounted) return;
      setCurrentLocation(coords);
      setMapCenter(coords);
    });

    // Continuously watch GPS position in background with enableHighAccuracy: true
    const stopWatching = watchUserPosition((liveCoords, details) => {
      if (unmounted) return;
      setCurrentLocation(liveCoords);
      if (details) {
        if (details.heading !== null && details.heading !== undefined) {
          setUserHeading(details.heading);
        }
        if (details.speed !== null && details.speed !== undefined) {
          setUserSpeed(details.speed);
        }
      }
    });

    return () => {
      unmounted = true;
      stopWatching();
    };
  }, []);

  // Calculate route handler
  const calculateCurrentRoute = useCallback(async () => {
    if (allStops.length < 2) return;
    setIsCalculatingRoute(true);
    try {
      const { primary, alternatives } = await calculateRoute(
        allStops,
        transportMode,
        preferences,
        travelPreferences
      );
      setActiveRoute(primary);
      setAlternativeRoutes(alternatives);
      setSelectedRouteIndex(0);

      // Load places along this route
      const routePlaces = await getPlacesAlongRoute(selectedCategory || undefined, primary);
      setPlaces(routePlaces);
    } catch (err) {
      console.error('Failed to calculate route:', err);
    } finally {
      setIsCalculatingRoute(false);
    }
  }, [allStops, transportMode, preferences, travelPreferences, selectedCategory]);

  // Recalculate route when stops change or mode/preferences change
  useEffect(() => {
    if (allStops.length >= 2) {
      calculateCurrentRoute();
    } else {
      setActiveRoute(null);
      setAlternativeRoutes([]);
    }
  }, [origin, destination, waypoints.length, transportMode, travelPreferences]);

  // Update places when category or route changes
  useEffect(() => {
    getPlacesAlongRoute(selectedCategory || undefined, activeRoute || undefined, mapCenter).then(
      (loaded) => {
        setPlaces(loaded);
      }
    );
  }, [selectedCategory, activeRoute]);

  // Trigger Google Maps Grounding via Gemini API
  const triggerGoogleMapsGrounding = useCallback(
    async (catQuery?: string) => {
      setIsSearchingPlaces(true);
      const categoryToSearch = catQuery || selectedCategory || 'restaurants and cafes';
      const [lng, lat] = activeRoute?.geometry.coordinates[0] || mapCenter;

      try {
        const { text, groundedPlaces } = await fetchGoogleMapsGroundedPlaces(
          categoryToSearch,
          lat,
          lng
        );

        setGroundedSummary(text);
        if (groundedPlaces.length > 0) {
          setPlaces((prev) => {
            const combined = [...groundedPlaces, ...prev];
            return combined;
          });
        }
      } catch (err) {
        console.warn('Grounding fetch failed:', err);
      } finally {
        setIsSearchingPlaces(false);
      }
    },
    [selectedCategory, activeRoute, mapCenter]
  );

  // Route modifications
  const addWaypoint = useCallback((point: LocationPoint) => {
    setWaypoints((prev) => [...prev, point]);
  }, []);

  const removeWaypoint = useCallback((id: string) => {
    setWaypoints((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const moveWaypoint = useCallback((index: number, direction: 'up' | 'down') => {
    setWaypoints((prev) => {
      const copy = [...prev];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= copy.length) return prev;
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  }, []);

  const swapOriginDestination = useCallback(() => {
    setOrigin(destination);
    setDestination(origin);
  }, [origin, destination]);

  const clearRoute = useCallback(() => {
    setOrigin(null);
    setDestination(null);
    setWaypoints([]);
    setActiveRoute(null);
    setAlternativeRoutes([]);
    setIsNavigating(false);
  }, []);

  const selectRoute = useCallback(
    (index: number) => {
      if (index === 0 && activeRoute) {
        setSelectedRouteIndex(0);
      } else if (index > 0 && alternativeRoutes[index - 1]) {
        setSelectedRouteIndex(index);
        const newPrimary = alternativeRoutes[index - 1];
        const newAlts = [activeRoute!, ...alternativeRoutes.filter((_, i) => i !== index - 1)];
        setActiveRoute(newPrimary);
        setAlternativeRoutes(newAlts);
      }
    },
    [activeRoute, alternativeRoutes]
  );

  const addPlaceAsStop = useCallback(
    (place: PlaceDiscoveryItem) => {
      const newStop: LocationPoint = {
        id: `stop-${place.id}-${Date.now()}`,
        name: place.name,
        address: place.address,
        coordinates: place.coordinates,
        category: place.category,
      };

      if (!origin) {
        setOrigin(newStop);
      } else if (!destination) {
        setDestination(newStop);
      } else {
        // Insert as intermediate waypoint before destination
        setWaypoints((prev) => [...prev, newStop]);
      }

      // Close modal if open
      setActiveModal(null);
    },
    [origin, destination]
  );

  // Turn-by-Turn Navigation & Simulation
  const startNavigation = useCallback(() => {
    if (!activeRoute) return;
    setIsNavigating(true);
    setIsSimulating(true);
    setSimulationStepIndex(0);
    setMapPitch(55); // 3D driving angle

    // Center on route start
    const startCoord = activeRoute.geometry.coordinates[0];
    setMapCenter(startCoord);
    setMapZoom(17);

    // Initial instruction voice announcement
    const firstStep = activeRoute.steps[0];
    const initialInstruction = firstStep ? firstStep.instruction : 'Follow the highlighted route';

    setSimulationProgress({
      coordinates: startCoord,
      distanceRemainingMeters: activeRoute.distanceMeters,
      durationRemainingSeconds: activeRoute.durationSeconds,
      currentSpeedKmh: 48,
      currentInstruction: initialInstruction,
      nextInstruction: activeRoute.steps[1]?.instruction,
      maneuverType: firstStep?.maneuverType || 'depart',
      heading: 45,
    });

    if (settings.voiceGuidance) {
      voiceNavigator.speak(`Starting navigation to ${destination?.name || 'your destination'}. ${initialInstruction}`, true);
    }
  }, [activeRoute, destination, settings.voiceGuidance]);

  const startDirectNavigation = useCallback(
    (route: RouteResult, orig: LocationPoint, dest: LocationPoint, stops: LocationPoint[] = []) => {
      setOrigin(orig);
      setDestination(dest);
      setWaypoints(stops);
      setActiveRoute(route);
      setAlternativeRoutes([]);
      setIsNavigating(true);
      setIsSimulating(true);
      setSimulationStepIndex(0);
      setMapPitch(55);

      const startCoord = route.geometry.coordinates[0] || orig.coordinates;
      setMapCenter(startCoord);
      setMapZoom(16.5);

      const firstStep = route.steps[0];
      const initialInstruction = firstStep ? firstStep.instruction : `Follow route toward ${dest.name}`;
      setSimulationProgress({
        coordinates: startCoord,
        distanceRemainingMeters: route.distanceMeters,
        durationRemainingSeconds: route.durationSeconds,
        currentSpeedKmh: 52,
        currentInstruction: initialInstruction,
        nextInstruction: route.steps[1]?.instruction,
        maneuverType: firstStep?.maneuverType || 'depart',
        heading: 45,
      });

      if (settings.voiceGuidance) {
        voiceNavigator.speak(`Starting navigation to ${dest.name}. ${initialInstruction}`, true);
      }
    },
    [settings.voiceGuidance]
  );

  const stopNavigation = useCallback(() => {
    setIsNavigating(false);
    setIsSimulating(false);
    setMapPitch(0); // return to top-down flat view
    setMapBearing(0);
    voiceNavigator.stop();
  }, []);

  const toggleSimulationPause = useCallback(() => {
    setIsSimulating((prev) => !prev);
  }, []);

  // Simulation tick effect
  useEffect(() => {
    if (!isNavigating || !isSimulating || !activeRoute) return;

    const coords = activeRoute.geometry.coordinates;
    if (!coords || coords.length < 2) return;

    let currentIndex = 0;
    const interval = setInterval(() => {
      currentIndex++;
      if (currentIndex >= coords.length) {
        // Reached destination!
        clearInterval(interval);
        setIsSimulating(false);
        voiceNavigator.speak('You have arrived at your destination.');
        return;
      }

      const current = coords[currentIndex];
      const prev = coords[currentIndex - 1];

      // Calculate bearing
      const y = Math.sin((current[0] - prev[0]) * (Math.PI / 180)) * Math.cos(current[1] * (Math.PI / 180));
      const x =
        Math.cos(prev[1] * (Math.PI / 180)) * Math.sin(current[1] * (Math.PI / 180)) -
        Math.sin(prev[1] * (Math.PI / 180)) * Math.cos(current[1] * (Math.PI / 180)) * Math.cos((current[0] - prev[0]) * (Math.PI / 180));
      const heading = (Math.atan2(y, x) * 180) / Math.PI;

      // Calculate remaining fraction
      const fractionRemaining = 1 - currentIndex / coords.length;
      const remainingDist = Math.round(activeRoute.distanceMeters * fractionRemaining);
      const remainingDur = Math.round(activeRoute.durationSeconds * fractionRemaining);

      // Determine step
      const stepIdx = Math.min(
        activeRoute.steps.length - 1,
        Math.floor((currentIndex / coords.length) * activeRoute.steps.length)
      );
      setSimulationStepIndex(stepIdx);
      const step = activeRoute.steps[stepIdx];
      const nextStep = activeRoute.steps[stepIdx + 1];

      setSimulationProgress({
        coordinates: current,
        distanceRemainingMeters: remainingDist,
        durationRemainingSeconds: remainingDur,
        currentSpeedKmh: Math.round(38 + Math.random() * 12),
        currentInstruction: step ? step.instruction : 'Continue straight',
        nextInstruction: nextStep?.instruction,
        maneuverType: step?.maneuverType || 'straight',
        heading: (heading + 360) % 360,
      });

      // Camera smoothly follows puck in driving 3D perspective
      setMapCenter(current);
      setMapBearing((heading + 360) % 360);
    }, 1500);

    return () => clearInterval(interval);
  }, [isNavigating, isSimulating, activeRoute]);

  // Reset North
  const resetNorth = useCallback(() => {
    setMapBearing(0);
    setMapPitch(0);
  }, []);

  // Center on user GPS actively fetching fresh position
  const centerOnUser = useCallback(async () => {
    setIsFollowingUser(true);
    try {
      const coords = await getCurrentUserPosition();
      setCurrentLocation(coords);
      setMapCenter(coords);
      setMapZoom(16);

      const rev = await reverseGeocode(coords);
      if (!origin || origin.id.includes('live') || origin.id.includes('current')) {
        setOrigin({
          id: 'user-live-origin',
          name: `My Location (${rev.name})`,
          address: rev.address,
          coordinates: coords,
        });
      }
    } catch (e) {
      setMapCenter(currentLocation);
      setMapZoom(16);
    }
  }, [currentLocation, origin]);

  // Saved Places
  const toggleSaveLocation = useCallback((loc: LocationPoint) => {
    setSavedPlaces((prev) => {
      const exists = prev.some((p) => p.id === loc.id || (Math.abs(p.coordinates[0] - loc.coordinates[0]) < 0.001 && Math.abs(p.coordinates[1] - loc.coordinates[1]) < 0.001));
      if (exists) {
        return prev.filter((p) => p.id !== loc.id);
      } else {
        return [...prev, { ...loc, id: loc.id || `saved-${Date.now()}` }];
      }
    });
  }, []);

  const isLocationSaved = useCallback(
    (id: string) => {
      return savedPlaces.some((p) => p.id === id);
    },
    [savedPlaces]
  );

  // Trip Plans
  const saveTripPlan = useCallback((plan: TripPlan) => {
    setTripPlans((prev) => {
      const existing = prev.findIndex((p) => p.id === plan.id);
      if (existing >= 0) {
        const copy = [...prev];
        copy[existing] = plan;
        return copy;
      }
      return [plan, ...prev];
    });
  }, []);

  const deleteTripPlan = useCallback((id: string) => {
    setTripPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const loadTripIntoRoute = useCallback((plan: TripPlan) => {
    if (plan.stops.length >= 2) {
      setOrigin(plan.stops[0]);
      setDestination(plan.stops[plan.stops.length - 1]);
      setWaypoints(plan.stops.slice(1, plan.stops.length - 1));
      setActiveModal(null);
      setIsRoutePanelOpen(true);
    }
  }, []);

  const value = {
    currentLocation,
    setCurrentLocation,
    mapCenter,
    mapZoom,
    mapPitch,
    mapBearing,
    mapStyle,
    setMapCenter,
    setMapZoom,
    setMapPitch,
    setMapBearing,
    setMapStyle,
    resetNorth,
    centerOnUser,
    userHeading,
    setUserHeading,
    userSpeed,
    isFollowingUser,
    setIsFollowingUser,

    origin,
    destination,
    waypoints,
    allStops,
    setOrigin,
    setDestination,
    addWaypoint,
    removeWaypoint,
    moveWaypoint,
    swapOriginDestination,
    clearRoute,

    transportMode,
    setTransportMode,
    preferences,
    setPreferences,
    activeRoute,
    alternativeRoutes,
    selectedRouteIndex,
    selectRoute,
    isCalculatingRoute,
    calculateCurrentRoute,

    places,
    selectedCategory,
    setSelectedCategory,
    selectedPlace,
    setSelectedPlace,
    addPlaceAsStop,
    isSearchingPlaces,
    triggerGoogleMapsGrounding,
    groundedSummary,

    isNavigating,
    startNavigation,
    startDirectNavigation,
    stopNavigation,
    isSimulating,
    toggleSimulationPause,
    simulationStepIndex,
    simulationProgress,

    savedPlaces,
    toggleSaveLocation,
    isLocationSaved,
    tripPlans,
    saveTripPlan,
    deleteTripPlan,
    loadTripIntoRoute,

    activeModal,
    setActiveModal,
    isRoutePanelOpen,
    setIsRoutePanelOpen,
    isPlacesPanelOpen,
    setIsPlacesPanelOpen: handleSetIsPlacesPanelOpen,

    // Real-World Measurement Tool
    isMeasureToolActive,
    setIsMeasureToolActive,
    measurementPoints,
    setMeasurementPoints,
    clearMeasurement,

    // Quick City Jump & Teleportation
    isQuickCityBarOpen,
    setIsQuickCityBarOpen,
    teleportTarget,
    teleportTo,

    settings,
    updateSetting,

    offlineMode,
    setOfflineMode,
    downloadedRegions,
    refreshDownloadedRegions,
    regionBoundsToHighlight,
    setRegionBoundsToHighlight,

    // Travel Planner & Multi-Route Itinerary
    travelPreferences,
    setTravelPreferences,
    updateTravelPreferences,
    activePlannerTab,
    setActivePlannerTab,
    isTravelPlannerOpen,
    setIsTravelPlannerOpen: handleSetIsTravelPlannerOpen,
    addTouristSpotAsStop,
    addRestStopAsStop,
    addRefuelStationAsStop,
    acceptRecommendation,
    dismissRecommendation,
    dismissedRecIds,
    selectedRefuelStationId,
    setSelectedRefuelStationId,
    showFuelMapOverlay,
    setShowFuelMapOverlay,

    // Map Location / Pointer Selection
    droppedPin,
    setDroppedPin,
    isPointerSelectionMode,
    setIsPointerSelectionMode,
    pointerTargetField,
    setPointerTargetField,
    dropPinAtCoordinates,
    confirmPointerLocation,
  };

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
