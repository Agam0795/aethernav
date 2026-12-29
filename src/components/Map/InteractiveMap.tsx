import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as maplibregl from 'maplibre-gl';
import { useNavigation } from '../../context/NavigationContext';
import {
  formatDist,
  formatDur,
  formatTemp,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import { MAP_STYLES } from '../../constants/mapStyles';
import { reverseGeocode } from '../../services/geocodingService';
import { calculateDistanceKm } from '../../services/routingService';
import { Coordinates } from '../../types/navigation';
import {
  Compass,
  Layers,
  LocateFixed,
  Plus,
  Minus,
  Box,
  MapPin,
  Flag,
  Coffee,
  Utensils,
  Fuel,
  Hotel,
  Landmark,
  Eye,
  Crosshair,
  Copy,
  Check,
  Bookmark,
  X,
  Navigation2,
  ArrowRight,
  Sparkles,
  CornerUpRight,
  Sun,
  Moon,
  Mountain,
  Globe,
  Map as MapIcon,
  BedDouble,
  Car,
  Maximize2,
  Navigation,
  Ruler,
} from 'lucide-react';
import { MapHud } from './MapHud';
import { MeasureDistanceTool } from './MeasureDistanceTool';

const PLANNER_DAY_COLORS = ['#0d9488', '#d97706', '#4f46e5', '#e11d48', '#059669', '#7c3aed'];

function escHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatArrivalClock(totalMin: number): string {
  const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

function parseHHMM(hhmm: string): number {
  const [h, m] = (hhmm || '08:00').split(':').map(Number);
  return (h || 8) * 60 + (m || 0);
}

// Explicitly configure MapLibre Web Worker URL to prevent Vite 404 worker loader errors
if (typeof window !== 'undefined' && typeof maplibregl.setWorkerUrl === 'function') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
}

// High-Visibility Dual-Contrast Precision Target Crosshair SVG Cursor
const CUSTOM_CROSSHAIR_CURSOR = `url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2236%22%20height%3D%2236%22%20viewBox%3D%220%200%2036%2036%22%20fill%3D%22none%22%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%2218%22%20r%3D%2211%22%20stroke%3D%22%230f172a%22%20stroke-width%3D%223.4%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%2218%22%20r%3D%2211%22%20stroke%3D%22%2306b6d4%22%20stroke-width%3D%222%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%2218%22%20r%3D%225%22%20stroke%3D%22%23ffffff%22%20stroke-width%3D%221.2%22%2F%3E%3Cline%20x1%3D%2218%22%20y1%3D%222%22%20x2%3D%2218%22%20y2%3D%229%22%20stroke%3D%22%230f172a%22%20stroke-width%3D%223.6%22%20stroke-linecap%3D%22round%22%2F%3E%3Cline%20x1%3D%2218%22%20y1%3D%222%22%20x2%3D%2218%22%20y2%3D%229%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%2F%3E%3Cline%20x1%3D%2218%22%20y1%3D%2227%22%20x2%3D%2218%22%20y2%3D%2234%22%20stroke%3D%22%230f172a%22%20stroke-width%3D%223.6%22%20stroke-linecap%3D%22round%22%2F%3E%3Cline%20x1%3D%2218%22%20y1%3D%2227%22%20x2%3D%2218%22%20y2%3D%2234%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%2F%3E%3Cline%20x1%3D%222%22%20y1%3D%2218%22%20x2%3D%229%22%20y2%3D%2218%22%20stroke%3D%22%230f172a%22%20stroke-width%3D%223.6%22%20stroke-linecap%3D%22round%22%2F%3E%3Cline%20x1%3D%222%22%20y1%3D%2218%22%20x2%3D%229%22%20y2%3D%2218%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%2F%3E%3Cline%20x1%3D%2227%22%20y1%3D%2218%22%20x2%3D%2234%22%20y2%3D%2218%22%20stroke%3D%22%230f172a%22%20stroke-width%3D%223.6%22%20stroke-linecap%3D%22round%22%2F%3E%3Cline%20x1%3D%2227%22%20y1%3D%2218%22%20x2%3D%2234%22%20y2%3D%2218%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%2218%22%20r%3D%222.2%22%20fill%3D%22%23e11d48%22%20stroke%3D%22%23ffffff%22%20stroke-width%3D%220.8%22%2F%3E%3C%2Fsvg%3E") 18 18, crosshair`;

export const InteractiveMap: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);

  const {
    currentLocation,
    mapCenter,
    mapZoom,
    mapPitch,
    mapBearing,
    mapStyle,
    setMapCenter,
    setMapZoom,
    setMapPitch,
    setMapBearing,
    resetNorth,
    centerOnUser,
    origin,
    destination,
    waypoints,
    activeRoute,
    alternativeRoutes,
    selectRoute,
    places,
    setSelectedPlace,
    setOrigin,
    setDestination,
    addWaypoint,
    isNavigating,
    simulationProgress,
    setMapStyle,
    regionBoundsToHighlight,
    setCurrentLocation,
    userHeading,
    isFollowingUser,
    setIsFollowingUser,
    addTouristSpotAsStop,
    addRestStopAsStop,
    addRefuelStationAsStop,
    activePlannerTab,
    setActivePlannerTab,
    isTravelPlannerOpen,
    setIsTravelPlannerOpen,
    selectedRefuelStationId,
    setSelectedRefuelStationId,
    showFuelMapOverlay,
    setShowFuelMapOverlay,
    droppedPin,
    setDroppedPin,
    isPointerSelectionMode,
    setIsPointerSelectionMode,
    pointerTargetField,
    setPointerTargetField,
    dropPinAtCoordinates,
    confirmPointerLocation,
    toggleSaveLocation,
    isLocationSaved,
    isRoutePanelOpen,
    setIsRoutePanelOpen,
    isPlacesPanelOpen,
    setIsPlacesPanelOpen,
    setSelectedCategory,
    isMeasureToolActive,
    setIsMeasureToolActive,
    measurementPoints,
    setMeasurementPoints,
    clearMeasurement,
    teleportTarget,
  } = useNavigation();

  const [isLayerPickerOpen, setIsLayerPickerOpen] = useState(false);
  const [plannerLayerMode, setPlannerLayerMode] = useState<'all' | 'attractions' | 'hotels'>('all');
  const plannerMarkersRef = useRef<maplibregl.Marker[]>([]);

  const {
    request: plannerRequest,
    prefs: plannerPrefs,
    updatePrefs: updatePlannerPrefs,
    plan: plannerPlan,
    routes: plannerRoutes,
    selectedRoute: plannerSelectedRoute,
    setSelectedRouteId: setPlannerSelectedRouteId,
    updateRequest: updatePlannerRequest,
    togglePoi: togglePlannerPoi,
    addCustomStop: addPlannerCustomStop,
    weatherByStopId,
    focusedStopId,
    focusedDayNumber,
    setTab: setPlannerTab,
    sendToLiveNav,
  } = useUnifiedTrip();

  const fitPlannerRoute = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map || !plannerSelectedRoute || plannerSelectedRoute.geometry.length < 2) return;
    const bounds = plannerSelectedRoute.geometry.reduce(
      (b, c) => b.extend(c),
      new maplibregl.LngLatBounds(plannerSelectedRoute.geometry[0], plannerSelectedRoute.geometry[0])
    );
    map.fitBounds(bounds, {
      padding: { top: 80, bottom: 118, left: 56, right: 64 },
      maxZoom: 12,
      duration: 650,
    });
  }, [plannerSelectedRoute]);
  const [isCopiedCoords, setIsCopiedCoords] = useState<boolean>(false);
  const [hoverCoords, setHoverCoords] = useState<Coordinates | null>(null);
  const [mouseScreenPos, setMouseScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    lng: number;
    lat: number;
  } | null>(null);

  const lastCenteredPinIdRef = useRef<string | null>(null);
  const isMeasureToolActiveRef = useRef(isMeasureToolActive);
  isMeasureToolActiveRef.current = isMeasureToolActive;
  const measurementMarkersRef = useRef<maplibregl.Marker[]>([]);

  // Smoothly center the map on coordinates with an animated parabolic zoom effect
  const centerAndZoomOnPin = useCallback(
    (coords: Coordinates, extraZoomBoost: number = 0) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      const currentZoom = map.getZoom();
      // Ensure smooth zooming into high-precision level (min 15.6, or up to 18)
      const targetZoom = Math.min(18, Math.max(currentZoom + (extraZoomBoost || 1.2), isPointerSelectionMode ? 16 : 15.6));

      map.flyTo({
        center: coords,
        zoom: targetZoom,
        speed: 1.15, // Smooth flight speed
        curve: 1.42, // Smooth parabolic flight curve that lifts and glides into position
        easing: (t) => t * (2 - t), // Cubic ease-out
        essential: true,
      });
    },
    [isPointerSelectionMode]
  );

  // Mouse move and mouseout listener to track hover coordinates and screen position during pointer selection mode
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const onMouseMove = (e: maplibregl.MapMouseEvent) => {
      if (isPointerSelectionMode) {
        setHoverCoords([e.lngLat.lng, e.lngLat.lat]);
        setMouseScreenPos({ x: e.point.x, y: e.point.y });
      }
    };

    const onMouseOut = () => {
      setMouseScreenPos(null);
    };

    map.on('mousemove', onMouseMove);
    map.on('mouseout', onMouseOut);
    return () => {
      map.off('mousemove', onMouseMove);
      map.off('mouseout', onMouseOut);
    };
  }, [isPointerSelectionMode]);

  // Ensure the map centers smoothly on newly selected or dropped pins with animated zoom effect
  useEffect(() => {
    if (!droppedPin) return;
    if (lastCenteredPinIdRef.current !== droppedPin.id) {
      lastCenteredPinIdRef.current = droppedPin.id;
      centerAndZoomOnPin(droppedPin.coordinates);
    }
  }, [droppedPin, centerAndZoomOnPin]);

  const handleCopyCoordinates = () => {
    if (!droppedPin) return;
    const text = `${droppedPin.coordinates[1].toFixed(6)}, ${droppedPin.coordinates[0].toFixed(6)}`;
    navigator.clipboard.writeText(text);
    setIsCopiedCoords(true);
    setTimeout(() => setIsCopiedCoords(false), 2000);
  };

  const handleNavigateToPin = () => {
    if (!droppedPin) return;
    if (!origin) {
      setOrigin({
        id: 'user-current-loc',
        name: 'My Location',
        address: 'Current Device Location',
        coordinates: currentLocation,
      });
    }
    setDestination(droppedPin);
    setIsRoutePanelOpen(true);
    if (isPointerSelectionMode) {
      setIsPointerSelectionMode(false);
      setPointerTargetField(null);
    }
  };

  const handleSetAsOrigin = () => {
    if (!droppedPin) return;
    setOrigin(droppedPin);
    updatePlannerRequest({
      origin: {
        name: droppedPin.name,
        address: droppedPin.address,
        lat: droppedPin.coordinates[1],
        lng: droppedPin.coordinates[0],
      },
    });
    if (isPointerSelectionMode) {
      setIsPointerSelectionMode(false);
      setPointerTargetField(null);
    }
  };

  const handleSetAsDestination = () => {
    if (!droppedPin) return;
    setDestination(droppedPin);
    updatePlannerRequest({
      destination: {
        name: droppedPin.name,
        address: droppedPin.address,
        lat: droppedPin.coordinates[1],
        lng: droppedPin.coordinates[0],
      },
    });
    if (isPointerSelectionMode) {
      setIsPointerSelectionMode(false);
      setPointerTargetField(null);
    }
  };

  const handleAddAsWaypoint = () => {
    if (!droppedPin) return;
    addWaypoint(droppedPin);
    if (plannerSelectedRoute) {
      addPlannerCustomStop({
        name: droppedPin.name,
        address: droppedPin.address,
        lat: droppedPin.coordinates[1],
        lng: droppedPin.coordinates[0],
      });
    }
    if (isPointerSelectionMode) {
      setIsPointerSelectionMode(false);
      setPointerTargetField(null);
    }
  };

  const formatPinDistance = (distKm: number) => {
    if (distKm < 1) {
      return `${Math.round(distKm * 1000)} m`;
    }
    return `${distKm.toFixed(1)} km`;
  };

  // Markers references
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destMarkerRef = useRef<maplibregl.Marker | null>(null);
  const waypointMarkersRef = useRef<maplibregl.Marker[]>([]);
  const placeMarkersRef = useRef<maplibregl.Marker[]>([]);
  const touristMarkersRef = useRef<maplibregl.Marker[]>([]);
  const restStopMarkersRef = useRef<maplibregl.Marker[]>([]);
  const refuelMarkersRef = useRef<maplibregl.Marker[]>([]);
  const overnightMarkersRef = useRef<maplibregl.Marker[]>([]);
  const exhaustionMarkerRef = useRef<maplibregl.Marker | null>(null);
  const droppedPinMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const navPuckMarkerRef = useRef<maplibregl.Marker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const currentStyleDef = MAP_STYLES.find((s) => s.id === mapStyle);
    const styleSource = currentStyleDef ? (currentStyleDef.styleUrl as any) : (MAP_STYLES[0].styleUrl as any);

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: styleSource,
      center: mapCenter,
      zoom: mapZoom,
      pitch: mapPitch,
      bearing: mapBearing,
      attributionControl: false,
    });

    mapInstanceRef.current = map;

    map.on('moveend', () => {
      if (!isNavigating) {
        const c = map.getCenter();
        setMapCenter([c.lng, c.lat]);
        setMapZoom(map.getZoom());
        setMapPitch(map.getPitch());
        setMapBearing(map.getBearing());
      }
    });

    // Detect user manual interaction to pause follow-user mode
    map.on('dragstart', () => {
      setIsFollowingUser(false);
    });
    map.on('rotatestart', () => {
      setIsFollowingUser(false);
    });
    map.on('pitchstart', () => {
      setIsFollowingUser(false);
    });

    // Click or tap on map to drop pin or inspect location
    map.on('click', (e) => {
      if (isMeasureToolActiveRef.current) {
        const coords: Coordinates = [e.lngLat.lng, e.lngLat.lat];
        setMeasurementPoints((prev) => [...prev, coords]);
        return;
      }
      if (map.getLayer('unified-planner-routes-line')) {
        const hitRoutes = map.queryRenderedFeatures(e.point, {
          layers: ['unified-planner-routes-line'],
        });
        if (hitRoutes.length > 0) return;
      }
      if (!isNavigating) {
        const coords: Coordinates = [e.lngLat.lng, e.lngLat.lat];
        dropPinAtCoordinates(coords);
        centerAndZoomOnPin(coords);
      }
      setContextMenu(null);
    });

    // Right-click or context menu for custom pin drop
    map.on('contextmenu', (e) => {
      e.preventDefault();
      if (!isNavigating) {
        const coords: Coordinates = [e.lngLat.lng, e.lngLat.lat];
        dropPinAtCoordinates(coords);
        centerAndZoomOnPin(coords);
      }
      setContextMenu({
        x: e.point.x,
        y: e.point.y,
        lng: e.lngLat.lng,
        lat: e.lngLat.lat,
      });
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [mapStyle, isNavigating, dropPinAtCoordinates, centerAndZoomOnPin]);

  // Camera Flight Listener for Global City Teleportation
  useEffect(() => {
    if (!teleportTarget || !mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo({
      center: teleportTarget.coords,
      zoom: teleportTarget.zoom || 13.5,
      speed: 1.15,
      curve: 1.42,
      essential: true,
    });
  }, [teleportTarget]);

  // Real-World Measurement Tool: Markers & Dashed Polyline Layer
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove old measurement markers
    measurementMarkersRef.current.forEach((m) => m.remove());
    measurementMarkersRef.current = [];

    const lineGeoJson: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
      type: 'FeatureCollection' as const,
      features:
        isMeasureToolActive && measurementPoints.length >= 2
          ? [
              {
                type: 'Feature',
                geometry: {
                  type: 'LineString',
                  coordinates: measurementPoints,
                },
                properties: {},
              },
            ]
          : [],
    };

    const source = map.getSource('measure-line-source') as maplibregl.GeoJSONSource | undefined;
    if (source) {
      source.setData(lineGeoJson);
    } else if (map.isStyleLoaded()) {
      try {
        map.addSource('measure-line-source', {
          type: 'geojson',
          data: lineGeoJson,
        });

        map.addLayer({
          id: 'measure-line-layer',
          type: 'line',
          source: 'measure-line-source',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#06b6d4',
            'line-width': 4,
            'line-dasharray': [2, 1.5],
          },
        });
      } catch (e) {}
    }

    if (!isMeasureToolActive || measurementPoints.length === 0) return;

    // Create numbered markers for each measurement point
    measurementPoints.forEach((coords, idx) => {
      const el = document.createElement('div');
      el.className =
        'flex items-center justify-center w-6 h-6 rounded-full bg-cyan-600 text-white font-extrabold text-[11px] shadow-lg border-2 border-white ring-2 ring-cyan-500/50 cursor-pointer select-none';
      el.textContent = `${idx + 1}`;
      el.title = `Measure Point #${idx + 1}: ${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`;

      const marker = new maplibregl.Marker({ element: el }).setLngLat(coords).addTo(map);
      measurementMarkersRef.current.push(marker);
    });
  }, [isMeasureToolActive, measurementPoints]);

  // Dedicated Interactive Dropped Pin Marker (Draggable, Animated with Pulse Ring)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!droppedPin) {
      if (droppedPinMarkerRef.current) {
        droppedPinMarkerRef.current.remove();
        droppedPinMarkerRef.current = null;
      }
      return;
    }

    if (!droppedPinMarkerRef.current) {
      const pinEl = document.createElement('div');
      pinEl.className = 'cursor-grab active:cursor-grabbing transform transition-transform hover:scale-110 group select-none pointer-events-auto';
      pinEl.innerHTML = `
        <div class="relative flex items-center justify-center -translate-y-4 pin-drop-animated">
          <!-- Ground pulse target ring with radar wave -->
          <div class="absolute -bottom-2 w-10 h-10 rounded-full bg-rose-500/35 pin-radar-ring pointer-events-none"></div>
          <div class="absolute -bottom-1 w-4 h-1.5 rounded-full bg-slate-950/45 blur-2xs pointer-events-none"></div>
          
          <!-- Modern Stylized Location Pin with Drop Pin Icon -->
          <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-rose-600 via-rose-500 to-red-500 border-[2.5px] border-white shadow-[0_4px_20px_rgba(225,29,72,0.7)] flex items-center justify-center text-white font-extrabold text-sm transform -rotate-45 rounded-br-none group-hover:scale-115 transition-transform duration-200">
            <span class="transform rotate-45 text-white text-base">📍</span>
          </div>
        </div>
      `;

      // Click pin to center and zoom with animated parabolic flight effect
      pinEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (droppedPin) {
          centerAndZoomOnPin(droppedPin.coordinates, 1.4);
        }
      });

      const marker = new maplibregl.Marker({ element: pinEl, draggable: true })
        .setLngLat(droppedPin.coordinates)
        .addTo(map);

      marker.on('dragend', () => {
        const lngLat = marker.getLngLat();
        const coords: Coordinates = [lngLat.lng, lngLat.lat];
        dropPinAtCoordinates(coords);
        centerAndZoomOnPin(coords, 0.4);
      });

      droppedPinMarkerRef.current = marker;
    } else {
      droppedPinMarkerRef.current.setLngLat(droppedPin.coordinates);
    }
  }, [droppedPin, dropPinAtCoordinates, centerAndZoomOnPin]);

  // Dynamic Map Cursor (High-Visibility Custom Crosshair when Pointer Mode / Selection is active)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const canvas = map.getCanvas();
    const container = map.getContainer();
    if (isPointerSelectionMode) {
      canvas.style.cursor = CUSTOM_CROSSHAIR_CURSOR;
      container.classList.add('map-selection-mode');
    } else {
      canvas.style.cursor = '';
      container.classList.remove('map-selection-mode');
    }
  }, [isPointerSelectionMode]);

  // Sync external camera state (e.g. from centerOnUser, simulation)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentCenter = map.getCenter();
    const dist = Math.hypot(currentCenter.lng - mapCenter[0], currentCenter.lat - mapCenter[1]);

    if (dist > 0.0001 || Math.abs(map.getZoom() - mapZoom) > 0.1 || Math.abs(map.getPitch() - mapPitch) > 1 || Math.abs(map.getBearing() - mapBearing) > 1) {
      if (isNavigating) {
        map.easeTo({
          center: mapCenter,
          zoom: mapZoom,
          pitch: mapPitch,
          bearing: mapBearing,
          duration: 1000,
        });
      } else {
        map.flyTo({
          center: mapCenter,
          zoom: mapZoom,
          pitch: mapPitch,
          bearing: mapBearing,
          duration: 800,
        });
      }
    }
  }, [mapCenter, mapZoom, mapPitch, mapBearing, isNavigating]);

  // Fit bounds when new active route is calculated
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !activeRoute || isNavigating) return;

    const coords = activeRoute.geometry.coordinates;
    if (coords && coords.length > 1) {
      const bounds = coords.reduce(
        (b, coord) => b.extend(coord as [number, number]),
        new maplibregl.LngLatBounds(coords[0] as [number, number], coords[0] as [number, number])
      );

      map.fitBounds(bounds, {
        padding: { top: 80, bottom: 118, left: 56, right: 64 },
        maxZoom: 16,
        duration: 1200,
      });
    }
  }, [activeRoute?.id, isNavigating]);

  // Render Routes (Primary & Alternatives)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const updateLayers = () => {
      // 1. Primary Route (only show NavigationContext route when navigating or no planner corridor is active)
      if (activeRoute && (isNavigating || !plannerSelectedRoute)) {
        const routeGeoJSON = {
          type: 'Feature' as const,
          properties: {},
          geometry: activeRoute.geometry,
        };

        if (map.getSource('primary-route-source')) {
          (map.getSource('primary-route-source') as maplibregl.GeoJSONSource).setData(routeGeoJSON);
        } else {
          map.addSource('primary-route-source', {
            type: 'geojson',
            data: routeGeoJSON,
          });

          // Outer Glow
          map.addLayer({
            id: 'primary-route-glow',
            type: 'line',
            source: 'primary-route-source',
            layout: {
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#06b6d4',
              'line-width': 12,
              'line-opacity': 0.45,
              'line-blur': 4,
            },
          });

          // Main line
          map.addLayer({
            id: 'primary-route-line',
            type: 'line',
            source: 'primary-route-source',
            layout: {
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#0284c7',
              'line-width': 6,
              'line-opacity': 0.95,
            },
          });

          // Inner dashed highlight
          map.addLayer({
            id: 'primary-route-inner',
            type: 'line',
            source: 'primary-route-source',
            layout: {
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': '#e0f2fe',
              'line-width': 2.5,
              'line-opacity': 0.9,
            },
          });
        }
      } else {
        if (map.getLayer('primary-route-inner')) map.removeLayer('primary-route-inner');
        if (map.getLayer('primary-route-line')) map.removeLayer('primary-route-line');
        if (map.getLayer('primary-route-glow')) map.removeLayer('primary-route-glow');
        if (map.getSource('primary-route-source')) map.removeSource('primary-route-source');
      }

      // Clean up any alternative route layers and sources so ONLY the real path is displayed on the map
      for (let i = 0; i < 10; i++) {
        const lineLayerId = `alt-route-line-${i}`;
        const sourceId = `alt-route-source-${i}`;
        if (map.getLayer(lineLayerId)) map.removeLayer(lineLayerId);
        if (map.getSource(sourceId)) map.removeSource(sourceId);
      }
    };

    if (map.isStyleLoaded()) {
      updateLayers();
    } else {
      map.once('style.load', updateLayers);
    }
  }, [activeRoute, alternativeRoutes, selectRoute, isNavigating, plannerSelectedRoute]);

  // Unified Route Planner Corridors & Day Color Segments on the SAME Live Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const applyPlannerRoutes = () => {
      const features: Array<{
        type: 'Feature';
        properties: { routeId: string; color: string; width: number; opacity: number };
        geometry: { type: 'LineString'; coordinates: [number, number][] };
      }> = [];

      if (!isNavigating && plannerSelectedRoute) {
        plannerRoutes.forEach((r) => {
          if (r.id === plannerSelectedRoute.id || r.geometry.length < 2) return;
          features.push({
            type: 'Feature',
            properties: { routeId: r.id, color: r.color, width: 4, opacity: 0.34 },
            geometry: { type: 'LineString', coordinates: r.geometry },
          });
        });

        if (plannerPrefs.showDaySegments && plannerSelectedRoute.days.length > 1) {
          plannerSelectedRoute.days.forEach((d, idx) => {
            if (d.segmentCoordinates.length < 2) return;
            const dimmed = focusedDayNumber !== null && focusedDayNumber !== d.dayNumber;
            features.push({
              type: 'Feature',
              properties: {
                routeId: plannerSelectedRoute.id,
                color: PLANNER_DAY_COLORS[idx % PLANNER_DAY_COLORS.length],
                width: focusedDayNumber === d.dayNumber ? 7.5 : 6,
                opacity: dimmed ? 0.25 : 0.96,
              },
              geometry: { type: 'LineString', coordinates: d.segmentCoordinates },
            });
          });
        } else if (plannerSelectedRoute.geometry.length >= 2) {
          features.push({
            type: 'Feature',
            properties: {
              routeId: plannerSelectedRoute.id,
              color: plannerSelectedRoute.color,
              width: 6,
              opacity: 0.96,
            },
            geometry: { type: 'LineString', coordinates: plannerSelectedRoute.geometry },
          });
        }
      }

      const fc = { type: 'FeatureCollection' as const, features };
      const src = map.getSource('unified-planner-routes') as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(fc);
      } else {
        map.addSource('unified-planner-routes', { type: 'geojson', data: fc });
        map.addLayer({
          id: 'unified-planner-routes-casing',
          type: 'line',
          source: 'unified-planner-routes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': mapStyle === 'navigation-dark' || mapStyle === 'starlight' ? '#0f172a' : '#ffffff',
            'line-width': ['+', ['get', 'width'], 3],
            'line-opacity': ['get', 'opacity'],
          },
        });
        map.addLayer({
          id: 'unified-planner-routes-line',
          type: 'line',
          source: 'unified-planner-routes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['get', 'width'],
            'line-opacity': ['get', 'opacity'],
          },
        });
        map.on('click', 'unified-planner-routes-line', (e) => {
          const id = e.features?.[0]?.properties?.routeId;
          if (typeof id === 'string') setPlannerSelectedRouteId(id);
        });
        map.on('mouseenter', 'unified-planner-routes-line', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'unified-planner-routes-line', () => {
          map.getCanvas().style.cursor = '';
        });
      }
    };

    if (map.isStyleLoaded()) applyPlannerRoutes();
    else map.once('style.load', applyPlannerRoutes);
  }, [
    isNavigating,
    plannerRoutes,
    plannerSelectedRoute,
    plannerPrefs.showDaySegments,
    focusedDayNumber,
    mapStyle,
    setPlannerSelectedRouteId,
  ]);

  // Fit bounds when a new planner route is selected
  useEffect(() => {
    if (!isNavigating && plannerSelectedRoute && !focusedStopId) {
      fitPlannerRoute();
    }
  }, [plannerSelectedRoute?.id, isNavigating]);

  // Planner Markers (A/B, numbered violet stops with weather + add/remove, amber hotel hubs)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    plannerMarkersRef.current.forEach((m) => m.remove());
    plannerMarkersRef.current = [];

    if (isNavigating || !plannerSelectedRoute || !plannerPlan) return;

    const addPin = (lng: number, lat: number, html: string, content: HTMLElement | string) => {
      const el = document.createElement('div');
      el.innerHTML = html;
      const popup = new maplibregl.Popup({ offset: 18 });
      if (typeof content === 'string') popup.setHTML(content);
      else popup.setDOMContent(content);
      plannerMarkersRef.current.push(
        new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).setPopup(popup).addTo(map)
      );
    };

    addPin(
      plannerPlan.request.origin.lng,
      plannerPlan.request.origin.lat,
      `<div class="w-8 h-8 rounded-full bg-blue-600 border-[3px] border-white shadow-lg flex items-center justify-center text-white text-[11px] font-extrabold">A</div>`,
      `<div class="text-xs font-bold">Start: ${escHtml(plannerPlan.request.origin.name)}</div>`
    );

    addPin(
      plannerPlan.request.destination.lng,
      plannerPlan.request.destination.lat,
      `<div class="w-8 h-8 rounded-full bg-rose-600 border-[3px] border-white shadow-lg flex items-center justify-center text-white text-[11px] font-extrabold">B</div>`,
      `<div class="text-xs font-bold">Destination: ${escHtml(plannerPlan.request.destination.name)}</div>`
    );

    const selectedIds = plannerSelectedRoute.selectedAttractions.map((p) => p.id);

    if (plannerLayerMode === 'all' || plannerLayerMode === 'attractions') {
      plannerSelectedRoute.attractions.slice(0, 24).forEach((p) => {
        const order = selectedIds.indexOf(p.id);
        const isSel = order !== -1;
        const wx = weatherByStopId.get(p.id);

        const dom = document.createElement('div');
        dom.className = 'text-xs space-y-1.5 min-w-[190px]';
        dom.innerHTML = `
          <div class="font-extrabold">${escHtml(p.name)}</div>
          <div class="text-[11px] opacity-75">${escHtml(p.category.replace('_', ' '))} · ${escHtml(formatDist(p.detourKm, plannerPrefs.distanceUnit))} detour · ★ ${p.rating.toFixed(1)}</div>
          ${wx ? `<div class="text-[11px] font-semibold text-sky-700">${escHtml(wx.condition)} · ${escHtml(formatTemp(wx.highF, plannerPrefs.tempUnit))}/${escHtml(formatTemp(wx.lowF, plannerPrefs.tempUnit))}</div>` : ''}
          <div class="text-[10px] opacity-60">${p.dataOrigin === 'verified_osm' ? 'Verified OSM' : 'Estimated'} · Score ${p.relevanceScore}</div>
        `;
        const btn = document.createElement('button');
        btn.className = `w-full mt-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white cursor-pointer ${isSel ? 'bg-rose-600' : 'bg-blue-600'}`;
        btn.textContent = isSel ? 'Remove stop' : '+ Add to route';
        btn.onclick = () => togglePlannerPoi(p.id);
        dom.appendChild(btn);

        addPin(
          p.lng,
          p.lat,
          isSel
            ? `<button type="button" class="w-7 h-7 rounded-full bg-violet-600 border-2 border-white shadow-md text-white text-[11px] font-extrabold cursor-pointer ${focusedStopId === p.id ? 'scale-125 ring-4 ring-violet-400/50' : ''}">${order + 1}</button>`
            : `<button type="button" class="w-4 h-4 rounded-full bg-slate-500/85 border-2 border-white shadow cursor-pointer hover:scale-125 transition-transform"></button>`,
          dom
        );
      });
    }

    if (plannerLayerMode === 'all' || plannerLayerMode === 'hotels') {
      plannerSelectedRoute.days.forEach((d) => {
        if (!d.overnightHub) return;
        addPin(
          d.overnightHub.lng,
          d.overnightHub.lat,
          `<button type="button" class="px-2 py-0.5 rounded-full bg-amber-500 border-2 border-white shadow-md text-white text-[10px] font-extrabold cursor-pointer">H · D${d.dayNumber}</button>`,
          `<div class="text-xs space-y-1">
            <div class="font-extrabold">Night ${d.dayNumber}: ${escHtml(d.overnightHub.city)}</div>
            <div class="text-[11px] opacity-75">Availability not live-verified</div>
          </div>`
        );
      });
    }

    return () => {
      plannerMarkersRef.current.forEach((m) => m.remove());
      plannerMarkersRef.current = [];
    };
  }, [
    isNavigating,
    plannerSelectedRoute,
    plannerPlan,
    plannerLayerMode,
    weatherByStopId,
    focusedStopId,
    plannerPrefs.distanceUnit,
    plannerPrefs.tempUnit,
    togglePlannerPoi,
  ]);

  // Focus selected stop from left rail
  useEffect(() => {
    if (!focusedStopId || !plannerSelectedRoute || !mapInstanceRef.current) return;
    const poi = plannerSelectedRoute.attractions.find((p) => p.id === focusedStopId);
    if (poi) {
      mapInstanceRef.current.flyTo({
        center: [poi.lng, poi.lat],
        zoom: Math.max(mapInstanceRef.current.getZoom(), 10.5),
        duration: 600,
      });
    }
  }, [focusedStopId, plannerSelectedRoute]);

  // Starlight & Streetlights View Effect
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const updateStarlight = () => {
      if (mapStyle === 'starlight') {
        const center = map.getCenter();
        const points: [number, number][] = [];
        // Generate realistic streetlights grid radiating through urban center
        for (let dx = -8; dx <= 8; dx++) {
          for (let dy = -8; dy <= 8; dy++) {
            if ((Math.abs(dx) + Math.abs(dy)) % 2 === 0 || Math.abs(dx) === 0 || Math.abs(dy) === 0) {
              points.push([
                center.lng + dx * 0.005 + (Math.sin(dx * 4) * 0.0015),
                center.lat + dy * 0.004 + (Math.cos(dy * 4) * 0.0015),
              ]);
            }
          }
        }

        const starlightGeoJSON = {
          type: 'FeatureCollection' as const,
          features: points.map((pt, i) => ({
            type: 'Feature' as const,
            properties: {
              color: i % 4 === 0 ? '#38bdf8' : i % 3 === 0 ? '#f59e0b' : '#fbbf24',
            },
            geometry: { type: 'Point' as const, coordinates: pt },
          })),
        };

        if (map.getSource('starlight-points-source')) {
          (map.getSource('starlight-points-source') as maplibregl.GeoJSONSource).setData(starlightGeoJSON);
        } else {
          map.addSource('starlight-points-source', {
            type: 'geojson',
            data: starlightGeoJSON,
          });

          // Outer Streetlight Glow
          map.addLayer({
            id: 'starlight-glow-layer',
            type: 'circle',
            source: 'starlight-points-source',
            paint: {
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 4, 14, 9, 18, 16],
              'circle-color': ['get', 'color'],
              'circle-opacity': 0.8,
              'circle-blur': 0.7,
            },
          });

          // Core Lamp Node
          map.addLayer({
            id: 'starlight-core-layer',
            type: 'circle',
            source: 'starlight-points-source',
            paint: {
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 14, 3, 18, 6],
              'circle-color': '#ffffff',
              'circle-opacity': 0.95,
            },
          });
        }
      } else {
        if (map.getLayer('starlight-core-layer')) map.removeLayer('starlight-core-layer');
        if (map.getLayer('starlight-glow-layer')) map.removeLayer('starlight-glow-layer');
        if (map.getSource('starlight-points-source')) map.removeSource('starlight-points-source');
      }
    };

    if (map.isStyleLoaded()) {
      updateStarlight();
    } else {
      map.once('style.load', updateStarlight);
    }
  }, [mapStyle]);

  // Offline Region Highlight Boundary
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !regionBoundsToHighlight) return;

    const { minLng, minLat, maxLng, maxLat } = regionBoundsToHighlight;
    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      {
        padding: { top: 90, bottom: 90, left: 90, right: 90 },
        duration: 900,
      }
    );

    const updateRegionHighlight = () => {
      const polygonGeoJSON = {
        type: 'Feature' as const,
        properties: {},
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [minLng, minLat],
              [maxLng, minLat],
              [maxLng, maxLat],
              [minLng, maxLat],
              [minLng, minLat],
            ],
          ],
        },
      };

      if (map.getSource('offline-region-source')) {
        (map.getSource('offline-region-source') as maplibregl.GeoJSONSource).setData(polygonGeoJSON);
      } else {
        map.addSource('offline-region-source', {
          type: 'geojson',
          data: polygonGeoJSON,
        });

        map.addLayer({
          id: 'offline-region-fill',
          type: 'fill',
          source: 'offline-region-source',
          paint: {
            'fill-color': '#06b6d4',
            'fill-opacity': 0.12,
          },
        });

        map.addLayer({
          id: 'offline-region-line',
          type: 'line',
          source: 'offline-region-source',
          paint: {
            'line-color': '#0891b2',
            'line-width': 2.5,
            'line-dasharray': [3, 2],
          },
        });
      }
    };

    if (map.isStyleLoaded()) {
      updateRegionHighlight();
    } else {
      map.once('style.load', updateRegionHighlight);
    }
  }, [regionBoundsToHighlight]);

  // Update Markers (Origin, Destination, Waypoints, User Location, Simulation Puck)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Origin Marker (only when navigating or no planner corridor overrides it)
    if (originMarkerRef.current) originMarkerRef.current.remove();
    if (origin && (isNavigating || !plannerSelectedRoute)) {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-110 transition-transform';
      el.innerHTML = `
        <div class="relative flex items-center justify-center">
          <div class="w-10 h-10 rounded-full bg-emerald-500 shadow-xl border-2 border-white flex items-center justify-center text-white font-bold text-sm">
            <svg class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>
          </div>
          <div class="absolute -bottom-2 w-2 h-2 bg-emerald-600 rotate-45"></div>
        </div>
      `;
      originMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat(origin.coordinates)
        .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(`<strong>Origin:</strong> ${origin.name}`))
        .addTo(map);
    }

    // Destination Marker (only when navigating or no planner corridor overrides it)
    if (destMarkerRef.current) destMarkerRef.current.remove();
    if (destination && (isNavigating || !plannerSelectedRoute)) {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-110 transition-transform';
      el.innerHTML = `
        <div class="relative flex items-center justify-center">
          <div class="w-10 h-10 rounded-full bg-rose-500 shadow-xl border-2 border-white flex items-center justify-center text-white font-bold text-sm">
            <svg class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
          </div>
          <div class="absolute -bottom-2 w-2 h-2 bg-rose-600 rotate-45"></div>
        </div>
      `;
      destMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat(destination.coordinates)
        .setPopup(new maplibregl.Popup({ offset: 25 }).setHTML(`<strong>Destination:</strong> ${destination.name}`))
        .addTo(map);
    }

    // Waypoint Markers (only when navigating or no planner corridor overrides them)
    waypointMarkersRef.current.forEach((m) => m.remove());
    waypointMarkersRef.current = [];
    if (isNavigating || !plannerSelectedRoute) {
      waypoints.forEach((wp, idx) => {
        const el = document.createElement('div');
        el.className = 'cursor-pointer transform hover:scale-110 transition-transform';
        el.innerHTML = `
          <div class="w-8 h-8 rounded-full bg-amber-500 border-2 border-white shadow-lg flex items-center justify-center text-white font-extrabold text-xs">
            ${idx + 1}
          </div>
        `;
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat(wp.coordinates)
          .setPopup(new maplibregl.Popup({ offset: 20 }).setHTML(`<strong>Stop ${idx + 1}:</strong> ${escHtml(wp.name)}`))
          .addTo(map);
        waypointMarkersRef.current.push(marker);
      });
    }

  }, [origin, destination, waypoints, isNavigating, plannerSelectedRoute]);

  // Dedicated High-Accuracy User Location Puck with Smooth Animation & Follow-User Mode
  const currentPuckCoordsRef = useRef<Coordinates>(currentLocation);
  const userMarkerAnimFrameRef = useRef<number | null>(null);
  const prevHeadingRef = useRef<number>(userHeading || 0);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Create marker element if not yet instantiated
    if (!userMarkerRef.current) {
      const userEl = document.createElement('div');
      userEl.className = 'user-location-puck-container pointer-events-none select-none';
      userEl.innerHTML = `
        <div class="relative flex items-center justify-center w-14 h-14">
          <!-- Direction Heading Cone Beam -->
          <div id="user-heading-cone" class="absolute -top-3 w-10 h-10 flex items-center justify-center transition-transform duration-200 ease-out origin-center pointer-events-none" style="display: ${userHeading !== null ? 'flex' : 'none'}; transform: rotate(${userHeading || 0}deg);">
            <div class="w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[16px] border-b-cyan-500 drop-shadow-[0_2px_6px_rgba(6,182,212,0.7)]"></div>
          </div>
          <!-- Outer Pulsing Radiance Halo -->
          <div class="absolute w-12 h-12 rounded-full bg-cyan-400/25 nav-pulse-ring"></div>
          <div class="absolute w-9 h-9 rounded-full bg-blue-500/20 animate-ping"></div>
          <!-- Core High-Definition Blue Puck with Glossy Ring -->
          <div class="relative w-5 h-5 rounded-full bg-gradient-to-tr from-blue-600 via-cyan-500 to-sky-400 border-[2.5px] border-white shadow-[0_2px_12px_rgba(2,132,199,0.8)] flex items-center justify-center">
            <div class="w-1.5 h-1.5 rounded-full bg-white shadow-sm"></div>
          </div>
        </div>
      `;
      userMarkerRef.current = new maplibregl.Marker({ element: userEl })
        .setLngLat(currentLocation)
        .addTo(map);
      currentPuckCoordsRef.current = currentLocation;
    }

    // Toggle user puck visibility if navigation simulation is active
    if (userMarkerRef.current) {
      userMarkerRef.current.getElement().style.display = isNavigating ? 'none' : 'block';
    }

    // Update heading cone rotation smoothly with shortest angular distance calculation
    const cone = document.getElementById('user-heading-cone');
    if (cone) {
      if (userHeading !== null && userHeading !== undefined) {
        cone.style.display = 'flex';
        const prevH = prevHeadingRef.current;
        // Normalize angle difference to [-180, 180] to prevent spinning around 360 degrees
        const diff = ((userHeading - (prevH % 360) + 540) % 360) - 180;
        const continuousHeading = prevH + diff;
        prevHeadingRef.current = continuousHeading;
        cone.style.transform = `rotate(${continuousHeading}deg)`;
      } else {
        cone.style.display = 'none';
      }
    }

    // Smooth Coordinate Interpolation
    const startCoord = currentPuckCoordsRef.current;
    const targetCoord = currentLocation;
    const dist = Math.hypot(targetCoord[0] - startCoord[0], targetCoord[1] - startCoord[1]);

    if (dist > 0.000005) {
      if (userMarkerAnimFrameRef.current) {
        cancelAnimationFrame(userMarkerAnimFrameRef.current);
      }

      const startTime = performance.now();
      const animDuration = 650; // ms

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / animDuration);
        // Smooth cubic ease-out
        const ease = 1 - Math.pow(1 - progress, 3);

        const currentLng = startCoord[0] + (targetCoord[0] - startCoord[0]) * ease;
        const currentLat = startCoord[1] + (targetCoord[1] - startCoord[1]) * ease;

        currentPuckCoordsRef.current = [currentLng, currentLat];

        if (userMarkerRef.current) {
          userMarkerRef.current.setLngLat([currentLng, currentLat]);
        }

        if (progress < 1) {
          userMarkerAnimFrameRef.current = requestAnimationFrame(step);
        } else {
          currentPuckCoordsRef.current = targetCoord;
        }
      };

      userMarkerAnimFrameRef.current = requestAnimationFrame(step);
    } else {
      userMarkerRef.current.setLngLat(targetCoord);
      currentPuckCoordsRef.current = targetCoord;
    }

    // Smooth Follow-User Camera Transition
    if (isFollowingUser && !isNavigating) {
      map.easeTo({
        center: currentLocation,
        duration: 800,
        easing: (t) => 1 - Math.pow(1 - t, 3), // cubic ease-out
      });
    }

    return () => {
      if (userMarkerAnimFrameRef.current) {
        cancelAnimationFrame(userMarkerAnimFrameRef.current);
      }
    };
  }, [currentLocation, userHeading, isFollowingUser, isNavigating]);

  // Places Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    placeMarkersRef.current.forEach((m) => m.remove());
    placeMarkersRef.current = [];

    places.forEach((place) => {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-125 transition-all group';

      // Pick category colors
      let bg = 'bg-cyan-600';
      if (place.category === 'restaurant') bg = 'bg-orange-500';
      else if (place.category === 'cafe') bg = 'bg-amber-600';
      else if (place.category === 'hotel') bg = 'bg-indigo-600';
      else if (place.category === 'gas_station') bg = 'bg-emerald-600';
      else if (place.category === 'hospital') bg = 'bg-rose-600';
      else if (place.category === 'attraction') bg = 'bg-purple-600';

      el.innerHTML = `
        <div class="flex items-center justify-center w-7 h-7 rounded-full ${bg} border-2 border-white shadow-md text-white text-xs font-bold">
          ★
        </div>
      `;

      el.addEventListener('click', () => {
        setSelectedPlace(place);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(place.coordinates)
        .setPopup(
          new maplibregl.Popup({ offset: 20 }).setHTML(`
            <div class="font-sans text-xs">
              <div class="font-bold text-slate-100">${place.name}</div>
              <div class="text-amber-300 font-medium mt-0.5">★ ${place.rating} (${place.reviewsCount})</div>
              ${place.distanceFromRouteKm ? `<div class="text-cyan-300 mt-1">${place.distanceFromRouteKm} km off route</div>` : ''}
            </div>
          `)
        )
        .addTo(map);

      placeMarkersRef.current.push(marker);
    });
  }, [places, setSelectedPlace]);

  // Tourist Spots, Rest Stops, Fuel Stations & Overnight Stay Markers along Active Route
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // 1. Clear previous markers
    touristMarkersRef.current.forEach((m) => m.remove());
    touristMarkersRef.current = [];
    restStopMarkersRef.current.forEach((m) => m.remove());
    restStopMarkersRef.current = [];
    refuelMarkersRef.current.forEach((m) => m.remove());
    refuelMarkersRef.current = [];
    overnightMarkersRef.current.forEach((m) => m.remove());
    overnightMarkersRef.current = [];

    if (!activeRoute) return;

    // 2. Tourist Spot Markers
    (activeRoute.touristSpots || []).forEach((spot) => {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-125 transition-all group';
      el.innerHTML = `
        <div class="flex items-center justify-center w-8 h-8 rounded-full bg-purple-600 border-2 border-white shadow-lg text-white font-extrabold text-xs">
          🏛️
        </div>
      `;

      const popupContent = document.createElement('div');
      popupContent.className = 'font-sans text-xs p-1 text-slate-800 space-y-1.5';
      popupContent.innerHTML = `
        <div class="font-extrabold text-sm text-slate-900">${spot.name}</div>
        <div class="text-[11px] text-slate-600">${spot.distanceFromRouteKm} km detour (~${spot.detourMinutes} mins)</div>
        <div class="text-[10px] text-amber-600 font-bold">★ ${spot.rating} (${spot.reviewsCount.toLocaleString()})</div>
      `;

      const btn = document.createElement('button');
      btn.className = 'w-full mt-1.5 px-3 py-1.5 rounded-xl bg-purple-600 text-white font-bold text-xs hover:bg-purple-700 active:scale-95 transition-all cursor-pointer';
      btn.textContent = '+ Add Stop to Route';
      btn.onclick = () => {
        addTouristSpotAsStop(spot);
      };
      popupContent.appendChild(btn);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(spot.coordinates)
        .setPopup(new maplibregl.Popup({ offset: 20 }).setDOMContent(popupContent))
        .addTo(map);

      touristMarkersRef.current.push(marker);
    });

    // 3. Rest Stop Markers
    (activeRoute.restStops || []).forEach((stop) => {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-125 transition-all group';
      el.innerHTML = `
        <div class="flex items-center justify-center w-8 h-8 rounded-full bg-teal-600 border-2 border-white shadow-lg text-white font-extrabold text-xs">
          ☕
        </div>
      `;

      const popupContent = document.createElement('div');
      popupContent.className = 'font-sans text-xs p-1 text-slate-800 space-y-1.5';
      popupContent.innerHTML = `
        <div class="font-extrabold text-sm text-slate-900">${stop.name}</div>
        <div class="text-[11px] text-teal-700 font-bold">Recommended: ~${stop.recommendedReachTime} (${stop.stopDurationMinutes} mins)</div>
        <div class="text-[10px] text-slate-500">${stop.facilities.slice(0, 3).join(' • ')}</div>
      `;

      const btn = document.createElement('button');
      btn.className = 'w-full mt-1.5 px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 active:scale-95 transition-all cursor-pointer';
      btn.textContent = '+ Add Rest Stop';
      btn.onclick = () => {
        addRestStopAsStop(stop);
      };
      popupContent.appendChild(btn);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(stop.coordinates)
        .setPopup(new maplibregl.Popup({ offset: 20 }).setDOMContent(popupContent))
        .addTo(map);

      restStopMarkersRef.current.push(marker);
    });

    // 4. Refueling Petrol Stations Markers
    (activeRoute.fuelPlan?.refuelStops || []).forEach((station) => {
      const isSelected = selectedRefuelStationId === station.id;
      const el = document.createElement('div');
      el.className = `cursor-pointer transition-all group ${isSelected ? 'scale-125 z-40' : 'hover:scale-125'}`;
      el.innerHTML = `
        <div class="relative flex items-center justify-center">
          ${isSelected ? '<div class="absolute -inset-1.5 rounded-full bg-rose-500/30 animate-ping"></div>' : ''}
          <div class="flex items-center gap-1 px-2 py-1 rounded-full bg-rose-600 text-white border-2 border-white shadow-xl font-black text-xs">
            <span>⛽</span>
            <span class="text-[10px] hidden sm:inline-block max-w-[80px] truncate font-bold">${station.brand.split(' ')[0]}</span>
          </div>
          <div class="absolute -bottom-1.5 w-2 h-2 bg-rose-600 rotate-45 border-r border-b border-white"></div>
        </div>
      `;

      const popupContent = document.createElement('div');
      popupContent.className = 'font-sans text-xs p-1 text-slate-800 space-y-2 min-w-[210px]';
      popupContent.innerHTML = `
        <div>
          <span class="text-[9px] font-black uppercase text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-full border border-rose-200">
            Refuel at km ${station.atKm}
          </span>
          <div class="font-extrabold text-sm text-slate-900 mt-1">${station.stationName}</div>
          <div class="text-[11px] text-slate-500 font-medium">${station.brand} • ${station.distanceFromRouteKm} km off route</div>
        </div>
        <div class="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-[11px]">
          <div>
            <div class="text-[9px] text-slate-400 font-bold uppercase">Fill Rec</div>
            <div class="font-bold text-slate-900">${station.litresToRefuel} Litres</div>
          </div>
          <div>
            <div class="text-[9px] text-slate-400 font-bold uppercase">Cost Est</div>
            <div class="font-bold text-emerald-600">₹${station.estimatedCost}</div>
          </div>
          <div>
            <div class="text-[9px] text-slate-400 font-bold uppercase">Reach</div>
            <div class="font-bold text-slate-700">${station.estimatedReachTime}</div>
          </div>
        </div>
        ${station.amenities ? `<div class="text-[10px] text-slate-500">${station.amenities.slice(0, 3).join(' • ')}</div>` : ''}
      `;

      const btn = document.createElement('button');
      btn.className = 'w-full mt-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm shadow-rose-600/30 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1';
      btn.innerHTML = '<span>+ Add Petrol Pump to Route</span>';
      btn.onclick = () => {
        addRefuelStationAsStop(station);
      };
      popupContent.appendChild(btn);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(station.coordinates)
        .setPopup(new maplibregl.Popup({ offset: 25 }).setDOMContent(popupContent))
        .addTo(map);

      el.addEventListener('click', () => {
        setSelectedRefuelStationId(station.id);
      });

      refuelMarkersRef.current.push(marker);
    });

    // 5. Overnight Stay Hub Markers
    (activeRoute.overnightSuggestions || []).forEach((ov) => {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-125 transition-all group';
      el.innerHTML = `
        <div class="flex items-center justify-center w-9 h-9 rounded-full bg-indigo-600 border-2 border-amber-300 shadow-xl text-white font-extrabold text-sm">
          🏨
        </div>
      `;

      const popupContent = document.createElement('div');
      popupContent.className = 'font-sans text-xs p-1 text-slate-800 space-y-1.5';
      popupContent.innerHTML = `
        <div class="font-extrabold text-sm text-indigo-900">Overnight Stopover: ${ov.city}</div>
        <div class="text-[11px] text-slate-600">Arrive ~${ov.recommendedArrival} • Depart ${ov.nextDayDeparture}</div>
      `;

      const btn = document.createElement('button');
      btn.className = 'w-full mt-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 active:scale-95 transition-all cursor-pointer';
      btn.textContent = 'View Hotels in City';
      btn.onclick = () => {
        setActivePlannerTab('hotels');
        setIsTravelPlannerOpen(true);
      };
      popupContent.appendChild(btn);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(ov.coordinates)
        .setPopup(new maplibregl.Popup({ offset: 20 }).setDOMContent(popupContent))
        .addTo(map);

      overnightMarkersRef.current.push(marker);
    });
  }, [
    activeRoute,
    addTouristSpotAsStop,
    addRestStopAsStop,
    addRefuelStationAsStop,
    setActivePlannerTab,
    setIsTravelPlannerOpen,
    selectedRefuelStationId,
    setSelectedRefuelStationId,
  ]);

  // Fly to selected refuel station when clicked in TravelPlannerPanel
  useEffect(() => {
    if (!selectedRefuelStationId || !activeRoute?.fuelPlan?.refuelStops) return;
    const station = activeRoute.fuelPlan.refuelStops.find((s) => s.id === selectedRefuelStationId);
    if (station && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({
        center: station.coordinates,
        zoom: 15.5,
        duration: 900,
      });
    }
  }, [selectedRefuelStationId, activeRoute]);

  // Dynamic Fuel Usage Map Overlay (Color-Coded Slices: Safe Emerald Green, Reserve Amber, Deficit Crimson Dashed)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const isFuelTab = activePlannerTab === 'fuel';
    const shouldShow = showFuelMapOverlay && activeRoute && !isNavigating && isFuelTab;

    const updateFuelOverlay = () => {
      if (!shouldShow || !activeRoute?.fuelPlan) {
        if (map.getLayer('fuel-safe-line')) map.removeLayer('fuel-safe-line');
        if (map.getLayer('fuel-reserve-line')) map.removeLayer('fuel-reserve-line');
        if (map.getLayer('fuel-exhaustion-line')) map.removeLayer('fuel-exhaustion-line');
        if (map.getSource('fuel-safe-source')) map.removeSource('fuel-safe-source');
        if (map.getSource('fuel-reserve-source')) map.removeSource('fuel-reserve-source');
        if (map.getSource('fuel-exhaustion-source')) map.removeSource('fuel-exhaustion-source');
        if (exhaustionMarkerRef.current) {
          exhaustionMarkerRef.current.remove();
          exhaustionMarkerRef.current = null;
        }
        return;
      }

      const coords = activeRoute.geometry.coordinates;
      if (!coords || coords.length < 2) return;

      const totalKm = activeRoute.distanceMeters / 1000;
      const currentRangeKm = activeRoute.fuelPlan.currentRangeKm || 0;
      const safeKm = currentRangeKm * 0.82;
      const emptyKm = currentRangeKm;

      // Calculate cumulative distances along route coordinates
      const cumDistances: number[] = [0];
      let runningKm = 0;
      for (let i = 1; i < coords.length; i++) {
        const segKm = calculateDistanceKm(coords[i - 1], coords[i]);
        runningKm += segKm;
        cumDistances.push(runningKm);
      }

      let safeIdx = 0;
      let emptyIdx = 0;
      for (let i = 0; i < cumDistances.length; i++) {
        if (cumDistances[i] <= safeKm) safeIdx = i;
        if (cumDistances[i] <= emptyKm) emptyIdx = i;
      }

      const safeSlice = coords.slice(0, Math.min(coords.length, safeIdx + 2));
      const reserveSlice = coords.slice(Math.max(0, safeIdx), Math.min(coords.length, emptyIdx + 2));
      const deficitSlice = coords.slice(Math.max(0, emptyIdx));

      // 1. Safe Range Line (Emerald Green)
      if (safeSlice.length >= 2) {
        const safeGeoJSON = {
          type: 'Feature' as const,
          properties: {},
          geometry: { type: 'LineString' as const, coordinates: safeSlice },
        };
        if (map.getSource('fuel-safe-source')) {
          (map.getSource('fuel-safe-source') as maplibregl.GeoJSONSource).setData(safeGeoJSON);
        } else {
          map.addSource('fuel-safe-source', { type: 'geojson', data: safeGeoJSON });
          map.addLayer({
            id: 'fuel-safe-line',
            type: 'line',
            source: 'fuel-safe-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': '#10b981',
              'line-width': isFuelTab ? 8 : 5,
              'line-opacity': 0.9,
            },
          });
        }
      }

      // 2. Reserve Range Line (Amber)
      if (reserveSlice.length >= 2 && safeKm < totalKm) {
        const reserveGeoJSON = {
          type: 'Feature' as const,
          properties: {},
          geometry: { type: 'LineString' as const, coordinates: reserveSlice },
        };
        if (map.getSource('fuel-reserve-source')) {
          (map.getSource('fuel-reserve-source') as maplibregl.GeoJSONSource).setData(reserveGeoJSON);
        } else {
          map.addSource('fuel-reserve-source', { type: 'geojson', data: reserveGeoJSON });
          map.addLayer({
            id: 'fuel-reserve-line',
            type: 'line',
            source: 'fuel-reserve-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': '#f59e0b',
              'line-width': isFuelTab ? 8 : 5,
              'line-opacity': 0.95,
            },
          });
        }
      }

      // 3. Fuel Deficit / Exhaustion Line (Crimson Dashed)
      if (deficitSlice.length >= 2 && emptyKm < totalKm) {
        const deficitGeoJSON = {
          type: 'Feature' as const,
          properties: {},
          geometry: { type: 'LineString' as const, coordinates: deficitSlice },
        };
        if (map.getSource('fuel-exhaustion-source')) {
          (map.getSource('fuel-exhaustion-source') as maplibregl.GeoJSONSource).setData(deficitGeoJSON);
        } else {
          map.addSource('fuel-exhaustion-source', { type: 'geojson', data: deficitGeoJSON });
          map.addLayer({
            id: 'fuel-exhaustion-line',
            type: 'line',
            source: 'fuel-exhaustion-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': '#ef4444',
              'line-width': isFuelTab ? 8 : 5,
              'line-opacity': 0.95,
              'line-dasharray': [2, 1.5],
            },
          });
        }

        // Exhaustion Point Flag Marker on the Map
        if (exhaustionMarkerRef.current) exhaustionMarkerRef.current.remove();
        const emptyCoord = coords[emptyIdx] || coords[0];
        const exEl = document.createElement('div');
        exEl.className = 'cursor-pointer animate-bounce z-30';
        exEl.innerHTML = `
          <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-600 text-white font-extrabold text-[10px] shadow-2xl border-2 border-white">
            <span>⚠️</span>
            <span>Tank Empty (~${Math.round(emptyKm)} km)</span>
          </div>
        `;
        exhaustionMarkerRef.current = new maplibregl.Marker({ element: exEl })
          .setLngLat(emptyCoord)
          .setPopup(new maplibregl.Popup({ offset: 15 }).setHTML(`
            <div class="text-xs p-1 text-slate-900 font-sans">
              <div class="font-extrabold text-rose-600">⚠️ Tank Depletion Zone</div>
              <div class="text-[11px] text-slate-600 mt-1">Vehicle fuel runs out at km ${Math.round(emptyKm)}. Refueling is required before this milestone.</div>
            </div>
          `))
          .addTo(map);
      } else {
        if (exhaustionMarkerRef.current) {
          exhaustionMarkerRef.current.remove();
          exhaustionMarkerRef.current = null;
        }
      }
    };

    if (map.isStyleLoaded()) {
      updateFuelOverlay();
    } else {
      map.once('style.load', updateFuelOverlay);
    }
  }, [activeRoute, showFuelMapOverlay, activePlannerTab, isNavigating]);

  // Turn-by-Turn Navigation Animated Arrow Puck
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (isNavigating) {
      if (!navPuckMarkerRef.current) {
        const puckEl = document.createElement('div');
        puckEl.id = 'nav-puck-element';
        puckEl.innerHTML = `
          <div class="relative flex items-center justify-center w-14 h-14">
            <div class="absolute w-12 h-12 rounded-full bg-cyan-400/30 nav-pulse-ring"></div>
            <div id="puck-chevron" class="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-500 shadow-2xl border-2 border-white flex items-center justify-center text-white transform transition-transform duration-700">
              <svg class="w-6 h-6 transform -rotate-45" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L19 21L12 17L5 21L12 2Z"/>
              </svg>
            </div>
          </div>
        `;
        navPuckMarkerRef.current = new maplibregl.Marker({ element: puckEl })
          .setLngLat(simulationProgress.coordinates)
          .addTo(map);
      } else {
        navPuckMarkerRef.current.setLngLat(simulationProgress.coordinates);
        const chevron = document.getElementById('puck-chevron');
        if (chevron) {
          chevron.style.transform = `rotate(${simulationProgress.heading}deg)`;
        }
      }
    } else {
      if (navPuckMarkerRef.current) {
        navPuckMarkerRef.current.remove();
        navPuckMarkerRef.current = null;
      }
    }
  }, [isNavigating, simulationProgress]);

  // Handle right-click context menu actions
  const handleContextMenuAction = async (action: 'origin' | 'destination' | 'waypoint' | 'live-location' | 'copy-coords' | 'drop-pin') => {
    if (!contextMenu) return;
    const coords: [number, number] = [contextMenu.lng, contextMenu.lat];
    if (action === 'copy-coords') {
      navigator.clipboard.writeText(`${coords[1].toFixed(6)}, ${coords[0].toFixed(6)}`);
      setIsCopiedCoords(true);
      setTimeout(() => setIsCopiedCoords(false), 2000);
      setContextMenu(null);
      return;
    }
    const loc = await dropPinAtCoordinates(coords);
    centerAndZoomOnPin(coords);
    if (action === 'origin') {
      setOrigin(loc);
      updatePlannerRequest({
        origin: { name: loc.name, address: loc.address, lat: loc.coordinates[1], lng: loc.coordinates[0] },
      });
    } else if (action === 'destination') {
      setDestination(loc);
      updatePlannerRequest({
        destination: { name: loc.name, address: loc.address, lat: loc.coordinates[1], lng: loc.coordinates[0] },
      });
    } else if (action === 'waypoint') {
      addWaypoint(loc);
      if (plannerSelectedRoute) {
        addPlannerCustomStop({ name: loc.name, address: loc.address, lat: loc.coordinates[1], lng: loc.coordinates[0] });
      }
    } else if (action === 'live-location') {
      setCurrentLocation(coords);
      setOrigin({
        id: 'user-live-origin',
        name: `My Location (${loc.name})`,
        address: loc.address,
        coordinates: coords,
      });
      try {
        localStorage.setItem('aethernav_last_known_location', JSON.stringify(coords));
      } catch (e) {}
    }
    setContextMenu(null);
  };

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${isPointerSelectionMode ? 'map-selection-mode' : ''}`}>
      {/* Map Container */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* High-Visibility Precision Floating Reticle Tooltip following cursor in Selection Mode */}
      {isPointerSelectionMode && !isNavigating && mouseScreenPos && hoverCoords && (
        <div
          className="absolute z-40 pointer-events-none transition-transform duration-75 ease-out select-none"
          style={{
            left: `${mouseScreenPos.x}px`,
            top: `${mouseScreenPos.y}px`,
            transform: 'translate(14px, 14px)',
          }}
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/92 text-white border border-cyan-400/50 shadow-2xl backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
            <span className="text-[10px] font-mono font-semibold text-cyan-300 tabular-nums">
              {hoverCoords[1].toFixed(5)}, {hoverCoords[0].toFixed(5)}
            </span>
            <span className="text-[9px] text-slate-300 font-medium pl-1.5 border-l border-white/15 whitespace-nowrap">
              Tap to pin
            </span>
          </div>
        </div>
      )}

      {/* Unified Top-Left Map Filter & Tool Strip */}
      {!isNavigating && (
        <div className="absolute top-3 left-3 z-25 flex flex-wrap items-center gap-1.5 pointer-events-auto max-w-[calc(100%-4.5rem)]">
          {plannerSelectedRoute && (
            <>
              <button
                type="button"
                onClick={() => updatePlannerPrefs({ showDaySegments: !plannerPrefs.showDaySegments })}
                className={`h-8 px-3 rounded-full text-[11px] font-bold backdrop-blur-md border shadow-sm cursor-pointer transition-colors ${
                  plannerPrefs.showDaySegments
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white/95 text-slate-700 border-slate-200'
                }`}
              >
                Day Colors
              </button>

              <button
                type="button"
                onClick={() => setPlannerLayerMode((m) => (m === 'attractions' ? 'all' : 'attractions'))}
                className={`h-8 px-3 rounded-full text-[11px] font-bold backdrop-blur-md border shadow-sm flex items-center gap-1 cursor-pointer transition-colors ${
                  plannerLayerMode === 'attractions'
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-white/95 text-slate-700 border-slate-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-violet-500" style={plannerLayerMode === 'attractions' ? { color: 'white' } : undefined} />
                <span>Sights ({plannerSelectedRoute.attractions.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setPlannerLayerMode((m) => (m === 'hotels' ? 'all' : 'hotels'))}
                className={`h-8 px-3 rounded-full text-[11px] font-bold backdrop-blur-md border shadow-sm flex items-center gap-1 cursor-pointer transition-colors ${
                  plannerLayerMode === 'hotels'
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white/95 text-slate-700 border-slate-200'
                }`}
              >
                <BedDouble className="w-3.5 h-3.5 text-amber-500" style={plannerLayerMode === 'hotels' ? { color: 'white' } : undefined} />
                <span>Hotels ({Math.max(0, plannerSelectedRoute.days.length - 1)})</span>
              </button>

              <button
                type="button"
                onClick={fitPlannerRoute}
                className="h-8 px-2.5 rounded-full bg-white/95 hover:bg-white backdrop-blur-md border border-slate-200 shadow-sm text-[11px] font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                title="Fit route to view"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">Fit</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsMeasureToolActive(!isMeasureToolActive)}
            className={`h-8 px-2.5 rounded-full backdrop-blur-md border shadow-sm text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              isMeasureToolActive
                ? 'bg-cyan-600 text-white border-cyan-600'
                : 'bg-white/95 hover:bg-white text-slate-700 border-slate-200'
            }`}
            title="Measure distance (M)"
          >
            <Ruler className="w-3 h-3" />
            <span className="hidden sm:inline">Measure</span>
          </button>
        </div>
      )}

      {/* Unified Vertical Map Controls Rail (shifts smoothly when right drawer opens, hides during live nav) */}
      {!isNavigating && (
        <div
          className={`absolute top-14 z-25 flex flex-col gap-2 transition-all duration-300 ${
            isPlacesPanelOpen || isTravelPlannerOpen ? 'right-[388px] hidden md:flex' : 'right-3 flex'
          }`}
        >
          {/* Navigation & Camera Rail Capsule */}
          <div className="flex flex-col rounded-2xl an-card overflow-hidden divide-y divide-slate-200/70">
            <button
              onClick={resetNorth}
              title="Reset orientation to North (N)"
              aria-label="Reset orientation to North"
              className="w-9 h-9 flex items-center justify-center text-slate-700 hover:text-cyan-700 hover:bg-slate-50 transition-colors cursor-pointer group"
            >
              <Compass
                className="w-4 h-4 transition-transform duration-300"
                style={{ transform: `rotate(${-mapBearing}deg)` }}
              />
            </button>
            <button
              onClick={() => setMapPitch(mapPitch > 20 ? 0 : 55)}
              title="Toggle 3D tilt (3)"
              aria-label="Toggle 3D tilt"
              className={`w-9 h-9 flex items-center justify-center transition-colors cursor-pointer ${
                mapPitch > 20
                  ? 'text-cyan-700 bg-cyan-50 font-bold'
                  : 'text-slate-700 hover:text-cyan-700 hover:bg-slate-50'
              }`}
            >
              <Box className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                const next = !isPointerSelectionMode;
                setIsPointerSelectionMode(next);
                if (!next) setPointerTargetField(null);
              }}
              title={isPointerSelectionMode ? 'Exit pinpoint mode (P)' : 'Pinpoint location on map (P)'}
              aria-label="Toggle pinpoint mode"
              className={`w-9 h-9 flex items-center justify-center transition-colors cursor-pointer ${
                isPointerSelectionMode
                  ? 'text-rose-600 bg-rose-50'
                  : 'text-slate-700 hover:text-rose-600 hover:bg-rose-50/70'
              }`}
            >
              <Crosshair className="w-4 h-4" />
            </button>
          </div>

          {/* Zoom Capsule */}
          <div className="flex flex-col rounded-2xl an-card overflow-hidden divide-y divide-slate-200/70">
            <button
              onClick={() => mapInstanceRef.current?.zoomIn()}
              title="Zoom in"
              aria-label="Zoom in"
              className="w-9 h-9 flex items-center justify-center text-slate-700 hover:text-cyan-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={() => mapInstanceRef.current?.zoomOut()}
              title="Zoom out"
              aria-label="Zoom out"
              className="w-9 h-9 flex items-center justify-center text-slate-700 hover:text-cyan-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {/* Locate & Map Style Capsule */}
          <div className="relative flex flex-col rounded-2xl an-card overflow-visible divide-y divide-slate-200/70">
            <button
              onClick={() => {
                centerOnUser();
                setIsFollowingUser(true);
              }}
              title={isFollowingUser ? 'Following your location' : 'Center on my location (C)'}
              aria-label="Center on my location"
              className={`w-9 h-9 rounded-t-2xl flex items-center justify-center transition-colors cursor-pointer ${
                isFollowingUser
                  ? 'text-cyan-700 bg-cyan-50'
                  : 'text-slate-700 hover:text-cyan-700 hover:bg-slate-50'
              }`}
            >
              <LocateFixed className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsLayerPickerOpen(!isLayerPickerOpen)}
              title="Switch map style"
              aria-label="Switch map style"
              className={`w-9 h-9 rounded-b-2xl flex items-center justify-center transition-colors cursor-pointer ${
                isLayerPickerOpen
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:text-cyan-700 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-4 h-4" />
            </button>

            {/* Layer Picker Popover */}
            {isLayerPickerOpen && (
              <div className="absolute right-12 bottom-0 w-64 p-1.5 rounded-2xl an-card z-50 flex flex-col gap-0.5 text-xs animate-in zoom-in-95">
                <div className="px-2.5 py-1.5 font-bold text-slate-900 uppercase tracking-wider text-[10px] border-b border-slate-100 flex items-center justify-between">
                  <span>Map Styles</span>
                  <span className="text-[9px] font-mono text-slate-400">MapLibre</span>
                </div>
                {MAP_STYLES.map((style) => {
                  const Icon =
                    style.id === 'streets'
                      ? Sun
                      : style.id === 'navigation-dark'
                      ? Moon
                      : style.id === 'voyager'
                      ? Compass
                      : style.id === 'satellite'
                      ? Globe
                      : style.id === 'terrain'
                      ? Mountain
                      : style.id === 'starlight'
                      ? Sparkles
                      : MapIcon;
                  const isActive = mapStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      onClick={() => {
                        setMapStyle(style.id);
                        setIsLayerPickerOpen(false);
                      }}
                      className={`flex items-start gap-2.5 p-2 rounded-xl text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className={`font-bold text-[11px] truncate ${isActive ? 'text-white' : 'text-slate-900'}`}>
                          {style.name.replace('OpenStreetMap ', '')}
                        </div>
                        <div className={`text-[10px] leading-tight mt-0.5 line-clamp-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {style.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Right-click pin context menu */}
      {contextMenu && (
        <div
          className="absolute z-50 rounded-2xl glass-panel bg-white/95 shadow-2xl border border-slate-200 p-1.5 w-56 flex flex-col text-xs text-slate-800 animate-in fade-in zoom-in-95 select-none"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <div className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            <span>Location Actions</span>
            <span className="text-[9px] text-slate-400">
              {contextMenu.lat.toFixed(3)}, {contextMenu.lng.toFixed(3)}
            </span>
          </div>
          <button
            onClick={() => handleContextMenuAction('drop-pin')}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 hover:text-rose-700 text-left font-medium cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-rose-500" />
            <span>Drop Pin & Inspect Here</span>
          </button>
          <button
            onClick={() => handleContextMenuAction('live-location')}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-cyan-50 hover:text-cyan-800 text-left font-medium cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
            <span>Set My Live Location Here</span>
          </button>
          <button
            onClick={() => handleContextMenuAction('origin')}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 hover:text-emerald-700 text-left font-medium cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Directions From Here</span>
          </button>
          <button
            onClick={() => handleContextMenuAction('destination')}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 hover:text-rose-700 text-left font-medium cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>Directions To Here</span>
          </button>
          <button
            onClick={() => handleContextMenuAction('waypoint')}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-amber-50 hover:text-amber-700 text-left font-medium cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Add as Intermediate Stop</span>
          </button>
          <button
            onClick={() => handleContextMenuAction('copy-coords')}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 text-left font-medium border-t border-slate-100 mt-0.5 pt-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-slate-500" />
            <span>Copy GPS Coordinates</span>
          </button>
        </div>
      )}

      {/* Floating Pointer Selection Mode Active HUD Banner */}
      {isPointerSelectionMode && !isNavigating && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md pointer-events-auto animate-in slide-in-from-top-3">
          <div className="an-card border-rose-300/70 rounded-2xl p-2.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <Crosshair className="w-3.5 h-3.5 animate-spin-slow" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {pointerTargetField === 'origin'
                    ? 'Pick starting point'
                    : pointerTargetField === 'destination'
                    ? 'Pick destination'
                    : pointerTargetField === 'waypoint'
                    ? 'Pick intermediate stop'
                    : 'Pinpoint mode active'}
                </div>
                <p className="text-[10px] text-slate-500 font-mono truncate tabular-nums">
                  {hoverCoords
                    ? `${hoverCoords[1].toFixed(5)}, ${hoverCoords[0].toFixed(5)}`
                    : 'Click map or drag pin to refine'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {droppedPin && (
                <button
                  onClick={() => confirmPointerLocation(droppedPin)}
                  className="px-2.5 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Confirm</span>
                </button>
              )}
              <button
                onClick={() => {
                  setIsPointerSelectionMode(false);
                  setPointerTargetField(null);
                }}
                className="px-2.5 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[11px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Dropped Pin Inspector Card (stays neatly inside the live map pane) */}
      {droppedPin && !isNavigating && (
        <div
          className={`absolute z-30 w-[calc(100%-1.5rem)] max-w-xs pointer-events-auto animate-in slide-in-from-bottom-4 transition-all duration-300 ${
            plannerSelectedRoute ? 'bottom-[104px] right-3' : 'bottom-16 right-3'
          }`}
        >
          <div className="an-card rounded-2xl p-3.5 space-y-2.5 select-text">
            {/* Top Header Row */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-rose-500 via-rose-600 to-red-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-500/30">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-xs text-slate-900 truncate">
                      {droppedPin.name}
                    </h3>
                    {pointerTargetField && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 shrink-0">
                        {pointerTargetField}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                    {droppedPin.address}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setDroppedPin(null);
                  if (isPointerSelectionMode) {
                    setIsPointerSelectionMode(false);
                    setPointerTargetField(null);
                  }
                }}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors shrink-0 cursor-pointer"
                title="Dismiss pin"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Distance and Coordinates Row */}
            <div className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
              <div className="flex items-center gap-1.5 text-slate-600">
                <LocateFixed className="w-3.5 h-3.5 text-cyan-600" />
                <span className="font-bold text-slate-800">
                  {formatPinDistance(calculateDistanceKm(currentLocation, droppedPin.coordinates))}
                </span>
                <span className="text-slate-400 text-[11px]">away</span>
              </div>

              <button
                onClick={handleCopyCoordinates}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  isCopiedCoords
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs'
                }`}
                title="Copy Latitude, Longitude to clipboard"
              >
                {isCopiedCoords ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-500" />
                    <span>{droppedPin.coordinates[1].toFixed(4)}, {droppedPin.coordinates[0].toFixed(4)}</span>
                  </>
                )}
              </button>
            </div>

            {/* Pointer Selection Confirmation Button if in target field mode */}
            {pointerTargetField && (
              <button
                onClick={() => confirmPointerLocation(droppedPin)}
                className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Confirm as {pointerTargetField === 'origin' ? 'Starting Point' : pointerTargetField === 'destination' ? 'Destination' : 'Intermediate Stop'}</span>
              </button>
            )}

            {/* Primary Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                onClick={handleNavigateToPin}
                className="py-2.5 px-3 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold text-xs shadow-md shadow-cyan-600/20 active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                title="Calculate route from your location to this pin"
              >
                <CornerUpRight className="w-3.5 h-3.5" />
                <span>Navigate Here</span>
              </button>

              <button
                onClick={handleSetAsDestination}
                className="py-2.5 px-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200/80 active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                title="Set as Destination"
              >
                <MapPin className="w-3.5 h-3.5 text-rose-600" />
                <span>Set Destination</span>
              </button>
            </div>

            {/* Secondary Actions Row */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-100">
              <button
                onClick={handleSetAsOrigin}
                className="py-1.5 px-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                title="Set as Starting Point"
              >
                <Flag className="w-3 h-3 text-emerald-600" />
                <span>Set Start</span>
              </button>

              <button
                onClick={handleAddAsWaypoint}
                className="py-1.5 px-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                title="Add as Intermediate Stop"
              >
                <Plus className="w-3 h-3 text-amber-600" />
                <span>Add Stop</span>
              </button>

              <button
                onClick={() => toggleSaveLocation(droppedPin)}
                className={`py-1.5 px-2 rounded-xl font-semibold text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isLocationSaved(droppedPin.id)
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
                title="Save location"
              >
                <Bookmark className={`w-3 h-3 ${isLocationSaved(droppedPin.id) ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
                <span>{isLocationSaved(droppedPin.id) ? 'Saved' : 'Save'}</span>
              </button>
            </div>

            {/* Helper drag tip & Focus */}
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
              <span className="flex items-center gap-1">
                <span>💡</span>
                <span>Drag pin on map to fine-tune</span>
              </span>
              <button
                onClick={() => {
                  centerAndZoomOnPin(droppedPin.coordinates, 1.5);
                }}
                className="text-cyan-600 hover:text-cyan-800 font-bold hover:underline cursor-pointer flex items-center gap-1"
                title="Center and zoom into pin with animated camera flight"
              >
                <span>Focus Pin</span>
                <Sparkles className="w-3 h-3 text-cyan-500" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Re-Center Button when user has panned away */}
      {!isFollowingUser && !isNavigating && (
        <div className={`absolute ${plannerSelectedRoute ? 'bottom-[108px]' : 'bottom-16'} left-1/2 -translate-x-1/2 z-25 pointer-events-auto animate-in slide-in-from-bottom-2`}>
          <button
            onClick={() => {
              centerOnUser();
              setIsFollowingUser(true);
            }}
            className="flex items-center gap-1.5 px-3.5 h-8 rounded-full an-card text-[11px] font-bold text-slate-800 hover:text-cyan-700 active:scale-95 transition-all cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-cyan-600" />
            <span>Re-center</span>
          </button>
        </div>
      )}

      {/* Fuel Range Map Legend when on Fuel Tab */}
      {activePlannerTab === 'fuel' && isTravelPlannerOpen && activeRoute && !isNavigating && (
        <div className="absolute top-14 right-[388px] z-20 pointer-events-auto animate-in slide-in-from-right-2 hidden md:block">
          <div className="p-3 rounded-2xl an-card text-xs space-y-2 w-52">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
              <span className="font-extrabold text-[11px] text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Fuel className="w-3.5 h-3.5 text-rose-600" />
                <span>Fuel Range Map</span>
              </span>
              <button
                onClick={() => setShowFuelMapOverlay(!showFuelMapOverlay)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                  showFuelMapOverlay ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {showFuelMapOverlay ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="space-y-1.5 text-[11px] text-slate-600">
              <div className="flex items-center gap-2">
                <span className="w-3 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span>Safe Range (~{activeRoute.fuelPlan ? Math.round(activeRoute.fuelPlan.currentRangeKm * 0.82) : 0} km)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>Reserve (&lt;18%)</span>
              </div>
              {activeRoute.fuelPlan?.needsRefueling && (
                <div className="flex items-center gap-2 text-rose-600 font-bold">
                  <span className="w-3 h-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span>Deficit / Refuel Needed</span>
                </div>
              )}
              <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                <span className="text-xs">⛽</span>
                <span>Refueling Station</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Gentle Empty-Map Hint (no pre-fixed route!) */}
      {!plannerSelectedRoute && !activeRoute && !isNavigating && !droppedPin && (
        <div className="absolute bottom-16 xl:bottom-5 left-1/2 -translate-x-1/2 z-20 pointer-events-none hidden sm:block">
          <div className="px-4 py-2 rounded-full bg-slate-950/82 backdrop-blur-md text-white text-xs font-semibold shadow-xl border border-white/10 whitespace-nowrap">
            Enter From &amp; To, pick a starter corridor, or click the map to pin
          </div>
        </div>
      )}

      {/* Signature Arrival Summary Bar ("Without stays" / "With stays" + Direct Turn-by-Turn Drive) */}
      {plannerSelectedRoute && !isNavigating && (() => {
        const startMin = parseHHMM(plannerRequest.startTime);
        const nights = Math.max(0, plannerSelectedRoute.days.length - 1);
        const nonstopTotalMin =
          plannerSelectedRoute.durationMin +
          plannerSelectedRoute.selectedAttractions.reduce((s, p) => s + p.visitDurationMin, 0);
        const lastDay = plannerSelectedRoute.days[plannerSelectedRoute.days.length - 1];
        const withStaysTotalMin = lastDay
          ? nights * 1440 + Math.max(0, parseHHMM(lastDay.endTime) - startMin)
          : nonstopTotalMin;

        return (
          <div className="absolute bottom-3 left-3 right-3 xl:bottom-16 xl:right-auto z-25 pointer-events-auto">
            <div className="rounded-2xl bg-white/96 backdrop-blur-md border border-slate-200/90 shadow-2xl p-2.5 sm:px-4 sm:py-2.5 flex flex-wrap items-center gap-3 sm:gap-5">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Car className="w-4 h-4" />
                </span>
                <div className="leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Without stays
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatArrivalClock(startMin + nonstopTotalMin)}{' '}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
                      Day {Math.floor((startMin + nonstopTotalMin) / 1440) + 1}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 tabular-nums">
                    {formatDur(nonstopTotalMin)} · {formatDist(plannerSelectedRoute.distanceKm, plannerPrefs.distanceUnit)}
                  </div>
                </div>
              </div>

              <div className="h-8 w-px bg-slate-200 hidden sm:block" />

              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Moon className="w-4 h-4" />
                </span>
                <div className="leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    With stays
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {formatArrivalClock(startMin + withStaysTotalMin)}{' '}
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">
                      Day {plannerSelectedRoute.days.length}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 tabular-nums">
                    {nights === 0 ? 'No stay needed' : `${nights} night${nights > 1 ? 's' : ''}`} · {plannerSelectedRoute.fatigueRisk} fatigue
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setPlannerTab('itinerary')}
                  className="h-9 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Itinerary</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={sendToLiveNav}
                  className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  title="Start 3D turn-by-turn drive simulation right on this map"
                >
                  <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Drive</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Real-Time Telemetry Map HUD */}
      <MapHud />

      {/* Interactive Distance Measure Tool */}
      <MeasureDistanceTool />

      {/* Official OpenStreetMap Attribution Badge (bottom-right, symmetric with MapHud bottom-left) */}
      {!isNavigating && (
        <div className="hidden xl:flex absolute bottom-4 right-4 z-20 pointer-events-auto">
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 px-3 rounded-xl an-dock text-[10px] font-mono text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
            title="OpenStreetMap Foundation & contributors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span>OSM · ODbL</span>
          </a>
        </div>
      )}
    </div>
  );
};
