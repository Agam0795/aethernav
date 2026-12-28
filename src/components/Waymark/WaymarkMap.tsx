import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import {
  FlattenedStop,
  StopWeatherForecast,
  WaymarkLegInfo,
  WaymarkPreferences,
  WaymarkTrip,
} from '../../types/waymark';
import { MAP_STYLES } from '../../constants/mapStyles';
import {
  formatTemp,
  formatWaymarkDistance,
  formatWaymarkDuration,
} from '../../services/waymarkService';
import {
  Maximize2,
  Layers,
  Navigation,
  X,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

if (typeof window !== 'undefined' && typeof maplibregl.setWorkerUrl === 'function') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
}

interface WaymarkMapProps {
  trip: WaymarkTrip;
  flatStops: FlattenedStop[];
  legs: WaymarkLegInfo[];
  prefs: WaymarkPreferences;
  selectedLegKey: string | null;
  selectedStopId: string | null;
  weatherByStopId: Map<string, StopWeatherForecast>;
  isLoadingRoutes: boolean;
  onSelectLeg: (legKey: string | null) => void;
  onSelectStop: (stopId: string | null) => void;
  onUpdateMapStyle: (style: WaymarkPreferences['mapStyle']) => void;
  onOpenNotesForStop: (stopId: string) => void;
  onNavigateInAetherNav: () => void;
}

const WAYMARK_STYLE_IDS: WaymarkPreferences['mapStyle'][] = [
  'streets',
  'voyager',
  'terrain',
  'navigation-dark',
];

export const WaymarkMap: React.FC<WaymarkMapProps> = ({
  trip,
  flatStops,
  legs,
  prefs,
  selectedLegKey,
  selectedStopId,
  weatherByStopId,
  isLoadingRoutes,
  onSelectLeg,
  onSelectStop,
  onUpdateMapStyle,
  onOpenNotesForStop,
  onNavigateInAetherNav,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const lastFittedTripRef = useRef<string | null>(null);
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);

  const selectedLeg = legs.find((l) => l.key === selectedLegKey) || null;
  const anyFallbackLeg = legs.some((l) => l.source === 'estimated');
  const anyExcludeUnapplied =
    (prefs.avoidTolls || prefs.avoidHighways) &&
    legs.length > 0 &&
    legs.every((l) => l.source === 'osrm' && !l.excludeApplied);

  const fitToTrip = (animate = true) => {
    const map = mapRef.current;
    if (!map) return;

    const allCoords: [number, number][] = [];
    flatStops.forEach((f) => allCoords.push(f.stop.coordinates));
    legs.forEach((l) => l.coordinates.forEach((c) => allCoords.push(c)));

    if (allCoords.length === 0) return;
    if (allCoords.length === 1) {
      map.flyTo({ center: allCoords[0], zoom: 11, duration: animate ? 650 : 0 });
      return;
    }

    const bounds = allCoords.reduce(
      (b, c) => b.extend(c),
      new maplibregl.LngLatBounds(allCoords[0], allCoords[0])
    );

    map.fitBounds(bounds, {
      padding: { top: 64, bottom: 72, left: 56, right: 56 },
      maxZoom: 13,
      duration: animate ? 700 : 0,
    });
  };

  // Initialize / switch style
  useEffect(() => {
    if (!containerRef.current) return;
    const styleDef = MAP_STYLES.find((s) => s.id === prefs.mapStyle) || MAP_STYLES[0];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleDef.styleUrl as any,
      center: flatStops[0]?.stop.coordinates || [-121.8, 36.2],
      zoom: 6,
      attributionControl: false,
    });

    mapRef.current = map;

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'bottom-right');

    const handleLegClick = (e: maplibregl.MapLayerMouseEvent) => {
      const feature = e.features?.[0];
      const key = feature?.properties?.key;
      if (typeof key === 'string') {
        onSelectLeg(key);
      }
    };

    map.on('load', () => {
      map.on('click', 'waymark-legs-hit', handleLegClick);
      map.on('mouseenter', 'waymark-legs-hit', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'waymark-legs-hit', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [prefs.mapStyle]);

  // Draw color-coded day leg polylines
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const applyLayers = () => {
      const features = legs.map((leg) => {
        const isSelected = selectedLegKey === leg.key;
        const isDimmed = selectedLegKey !== null && !isSelected;
        return {
          type: 'Feature' as const,
          properties: {
            key: leg.key,
            color: leg.dayColor,
            width: isSelected ? 7 : 4.5,
            casingWidth: isSelected ? 11 : 7,
            opacity: isDimmed ? 0.32 : 0.94,
            dash: leg.source === 'estimated' ? 1 : 0,
          },
          geometry: {
            type: 'LineString' as const,
            coordinates: leg.coordinates,
          },
        };
      });

      const fc = {
        type: 'FeatureCollection' as const,
        features,
      };

      const existing = map.getSource('waymark-legs-source') as maplibregl.GeoJSONSource | undefined;
      if (existing) {
        existing.setData(fc);
        return;
      }

      map.addSource('waymark-legs-source', {
        type: 'geojson',
        data: fc,
      });

      // Invisible wide hit area for effortless clicking
      map.addLayer({
        id: 'waymark-legs-hit',
        type: 'line',
        source: 'waymark-legs-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': 'rgba(0,0,0,0)',
          'line-width': 18,
          'line-opacity': 0.01,
        },
      });

      // Crisp white casing for strong legibility over roads & terrain
      map.addLayer({
        id: 'waymark-legs-casing',
        type: 'line',
        source: 'waymark-legs-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': prefs.mapStyle === 'navigation-dark' ? '#0f172a' : '#ffffff',
          'line-width': ['get', 'casingWidth'],
          'line-opacity': ['get', 'opacity'],
        },
      });

      // Main color-coded leg line
      map.addLayer({
        id: 'waymark-legs-line',
        type: 'line',
        source: 'waymark-legs-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'width'],
          'line-opacity': ['get', 'opacity'],
        },
      });
    };

    if (map.isStyleLoaded()) {
      applyLayers();
    } else {
      map.once('load', applyLayers);
    }
  }, [legs, selectedLegKey, prefs.mapStyle]);

  // Numbered stop markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    flatStops.forEach((f) => {
      const isSelected = selectedStopId === f.stop.id;
      const wx = weatherByStopId.get(f.stop.id);

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `flex items-center justify-center rounded-full border-2 border-white text-white font-extrabold text-xs shadow-lg transition-transform cursor-pointer ${
        isSelected ? 'w-9 h-9 scale-115 ring-4 ring-slate-900/20 z-20' : 'w-7 h-7 hover:scale-110'
      }`;
      el.style.backgroundColor = f.dayColor;
      el.textContent = String(f.globalIndex);
      el.title = `${f.globalIndex}. ${f.stop.name} (Day ${f.dayNumber})`;

      const popupEl = document.createElement('div');
      popupEl.className = 'text-xs font-sans space-y-1.5 min-w-[190px]';

      const wxLine = wx
        ? `<div class="text-[11px] font-semibold text-cyan-700">${wx.condition} · ${formatTemp(wx.highF, prefs.tempUnit)}/${formatTemp(wx.lowF, prefs.tempUnit)}</div>`
        : '';

      popupEl.innerHTML = `
        <div class="flex items-center gap-1.5">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${f.dayColor}"></span>
          <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Day ${f.dayNumber} · Stop ${f.globalIndex}</span>
        </div>
        <div class="font-extrabold text-[13px] leading-snug">${f.stop.name}</div>
        <div class="text-[11px] opacity-75">${f.stop.location} · ${f.stop.durationMinutes}m</div>
        ${wxLine}
      `;

      const notesBtn = document.createElement('button');
      notesBtn.type = 'button';
      notesBtn.textContent = 'Open notes & weather →';
      notesBtn.className = 'mt-1 text-[11px] font-bold text-teal-600 hover:underline cursor-pointer block';
      notesBtn.onclick = () => onOpenNotesForStop(f.stop.id);
      popupEl.appendChild(notesBtn);

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectStop(f.stop.id);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(f.stop.coordinates)
        .setPopup(new maplibregl.Popup({ offset: 18 }).setDOMContent(popupEl))
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [flatStops, selectedStopId, weatherByStopId, prefs.tempUnit, onSelectStop, onOpenNotesForStop]);

  // Auto-fit when switching trips
  useEffect(() => {
    if (!mapRef.current || flatStops.length === 0) return;
    if (lastFittedTripRef.current !== trip.id) {
      lastFittedTripRef.current = trip.id;
      const timer = setTimeout(() => fitToTrip(false), 120);
      return () => clearTimeout(timer);
    }
  }, [trip.id, flatStops.length]);

  // Fly smoothly to selected leg
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLeg || selectedLeg.coordinates.length < 2) return;
    const bounds = selectedLeg.coordinates.reduce(
      (b, c) => b.extend(c),
      new maplibregl.LngLatBounds(selectedLeg.coordinates[0], selectedLeg.coordinates[0])
    );
    map.fitBounds(bounds, {
      padding: { top: 88, bottom: 100, left: 72, right: 72 },
      maxZoom: 12,
      duration: 650,
    });
  }, [selectedLegKey]);

  // Fly to selected stop
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedStopId || selectedLegKey) return;
    const found = flatStops.find((f) => f.stop.id === selectedStopId);
    if (found) {
      map.flyTo({ center: found.stop.coordinates, zoom: Math.max(map.getZoom(), 10.5), duration: 600 });
    }
  }, [selectedStopId]);

  return (
    <div className="relative w-full h-full bg-slate-200 overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left Day Legend */}
      {trip.days.some((d) => d.stops.length > 0) && (
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-10rem)] pointer-events-auto">
          {trip.days.map((day) => (
            <button
              key={day.id}
              type="button"
              onClick={() => {
                const firstStop = day.stops[0];
                if (firstStop) {
                  onSelectLeg(null);
                  onSelectStop(firstStop.id);
                }
              }}
              className="flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-white/92 backdrop-blur-md border border-slate-900/10 shadow-sm text-[11px] font-bold text-slate-800 hover:bg-white transition-colors cursor-pointer"
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: day.color }} />
              <span>Day {day.dayNumber}</span>
              <span className="text-slate-400 font-medium tabular-nums">({day.stops.length})</span>
            </button>
          ))}
        </div>
      )}

      {/* Top-Right Map Controls */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 pointer-events-auto">
        {isLoadingRoutes && (
          <span className="px-2.5 h-8 rounded-xl bg-white/92 backdrop-blur-md border border-slate-900/10 shadow-sm text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
            <span className="w-3 h-3 border-2 border-slate-300 border-t-teal-600 rounded-full animate-spin" />
            Routing...
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            onSelectLeg(null);
            fitToTrip(true);
          }}
          className="h-8 px-2.5 rounded-xl bg-white/92 hover:bg-white backdrop-blur-md border border-slate-900/10 shadow-sm text-[11px] font-bold text-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
          title="Fit full route"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Fit</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setStyleMenuOpen((v) => !v)}
            className={`h-8 w-8 rounded-xl backdrop-blur-md border shadow-sm flex items-center justify-center cursor-pointer transition-colors ${
              styleMenuOpen
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white/92 hover:bg-white text-slate-700 border-slate-900/10'
            }`}
            title="Map style"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>

          {styleMenuOpen && (
            <div className="absolute right-0 top-10 w-44 p-1 rounded-xl bg-white/98 backdrop-blur-md border border-slate-200 shadow-xl z-30">
              {WAYMARK_STYLE_IDS.map((id) => {
                const def = MAP_STYLES.find((s) => s.id === id);
                if (!def) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onUpdateMapStyle(id);
                      setStyleMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      prefs.mapStyle === id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {def.name.replace('OpenStreetMap ', '')}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onNavigateInAetherNav}
          disabled={flatStops.length < 2}
          className="h-8 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white shadow-sm text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
          title="Load this trip into AetherNav Live Turn-by-Turn Navigation"
        >
          <Navigation className="w-3 h-3" />
          <span className="hidden md:inline">Live Nav</span>
        </button>
      </div>

      {/* Diagnostic banners (honest about OSRM exclusion or fallback estimates) */}
      {(anyFallbackLeg || anyExcludeUnapplied) && (
        <div className="absolute bottom-14 left-3 z-20 max-w-xs pointer-events-auto">
          <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-50/95 border border-amber-200 text-amber-900 text-[11px] shadow-sm">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {anyFallbackLeg
                ? 'Some legs use straight-line road estimates because the public routing server was temporarily unavailable.'
                : 'Public OSM router ignored the avoid-tolls/highways modifier for one or more legs; standard driving route shown.'}
            </span>
          </div>
        </div>
      )}

      {/* Selected Leg Floating Summary Bar */}
      {selectedLeg && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-96 z-25 pointer-events-auto">
          <div className="rounded-2xl bg-slate-950/92 backdrop-blur-md text-white p-3 shadow-2xl border border-white/12 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedLeg.dayColor }} />
                <span>Day {selectedLeg.dayNumber} Leg</span>
                {selectedLeg.source === 'estimated' && (
                  <span className="text-amber-300">· Est.</span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold mt-0.5 truncate">
                <span className="truncate">{selectedLeg.fromStopName}</span>
                <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{selectedLeg.toStopName}</span>
              </div>
              <div className="text-[11px] text-cyan-300 font-semibold mt-0.5 tabular-nums">
                {formatWaymarkDistance(selectedLeg.distanceMeters, prefs.distanceUnit)} · {formatWaymarkDuration(selectedLeg.durationSeconds)} drive
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectLeg(null)}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
              title="Clear leg highlight"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Subtle Attribution */}
      <div className="absolute bottom-2 left-3 z-10 pointer-events-auto hidden sm:block">
        {!selectedLeg && (
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/80 text-slate-600 hover:text-slate-900 border border-slate-900/10"
          >
            OSM · ODbL
          </a>
        )}
      </div>
    </div>
  );
};
