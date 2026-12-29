import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import {
  formatDist,
  formatDur,
  formatTemp,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import { MAP_STYLES } from '../../constants/mapStyles';
import {
  ArrowRight,
  BedDouble,
  Car,
  Compass,
  Layers,
  Maximize2,
  Moon,
  Navigation,
} from 'lucide-react';

if (typeof window !== 'undefined' && typeof maplibregl.setWorkerUrl === 'function') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
}

const DAY_COLORS = ['#0d9488', '#d97706', '#4f46e5', '#e11d48', '#059669', '#7c3aed'];
const STYLE_IDS: Array<'streets' | 'voyager' | 'terrain' | 'navigation-dark'> = [
  'streets',
  'voyager',
  'terrain',
  'navigation-dark',
];

function formatClock(totalMin: number): string {
  const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

function parseHHMM(hhmm: string): number {
  const [h, m] = (hhmm || '08:00').split(':').map(Number);
  return (h || 8) * 60 + (m || 0);
}

function escHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const UnifiedMapCanvas: React.FC = () => {
  const {
    request,
    prefs,
    updatePrefs,
    plan,
    routes,
    selectedRoute,
    setSelectedRouteId,
    togglePoi,
    weatherByStopId,
    focusedStopId,
    focusedDayNumber,
    setTab,
    sendToLiveNav,
  } = useUnifiedTrip();

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [layerMode, setLayerMode] = useState<'all' | 'attractions' | 'hotels'>('all');
  const [styleOpen, setStyleOpen] = useState(false);

  const fitActive = () => {
    const map = mapRef.current;
    if (!map) return;
    if (selectedRoute && selectedRoute.geometry.length >= 2) {
      const bounds = selectedRoute.geometry.reduce(
        (b, c) => b.extend(c),
        new maplibregl.LngLatBounds(selectedRoute.geometry[0], selectedRoute.geometry[0])
      );
      map.fitBounds(bounds, {
        padding: { top: 72, bottom: 112, left: 56, right: 56 },
        maxZoom: 12,
        duration: 650,
      });
    }
  };

  useEffect(() => {
    if (!containerRef.current) return;
    const def = MAP_STYLES.find((s) => s.id === prefs.mapStyle) || MAP_STYLES[0];
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: def.styleUrl as any,
      center: selectedRoute?.geometry?.[0] || [77.209, 22.9734],
      zoom: selectedRoute ? 6 : 4.2,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [prefs.mapStyle]);

  // Draw alternative routes + selected corridor / daily segments
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      const features: Array<{
        type: 'Feature';
        properties: { routeId: string; color: string; width: number; opacity: number };
        geometry: { type: 'LineString'; coordinates: [number, number][] };
      }> = [];

      if (selectedRoute) {
        routes.forEach((r) => {
          if (r.id === selectedRoute.id || r.geometry.length < 2) return;
          features.push({
            type: 'Feature',
            properties: { routeId: r.id, color: r.color, width: 4, opacity: 0.34 },
            geometry: { type: 'LineString', coordinates: r.geometry },
          });
        });

        if (prefs.showDaySegments && selectedRoute.days.length > 1) {
          selectedRoute.days.forEach((d, idx) => {
            if (d.segmentCoordinates.length < 2) return;
            const dimmed = focusedDayNumber !== null && focusedDayNumber !== d.dayNumber;
            features.push({
              type: 'Feature',
              properties: {
                routeId: selectedRoute.id,
                color: DAY_COLORS[idx % DAY_COLORS.length],
                width: focusedDayNumber === d.dayNumber ? 7.5 : 6,
                opacity: dimmed ? 0.25 : 0.96,
              },
              geometry: { type: 'LineString', coordinates: d.segmentCoordinates },
            });
          });
        } else if (selectedRoute.geometry.length >= 2) {
          features.push({
            type: 'Feature',
            properties: {
              routeId: selectedRoute.id,
              color: selectedRoute.color,
              width: 6,
              opacity: 0.96,
            },
            geometry: { type: 'LineString', coordinates: selectedRoute.geometry },
          });
        }
      }

      const fc = { type: 'FeatureCollection' as const, features };
      const src = map.getSource('unified-routes') as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(fc);
      } else {
        map.addSource('unified-routes', { type: 'geojson', data: fc });
        map.addLayer({
          id: 'unified-routes-casing',
          type: 'line',
          source: 'unified-routes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': prefs.mapStyle === 'navigation-dark' ? '#0f172a' : '#ffffff',
            'line-width': ['+', ['get', 'width'], 3],
            'line-opacity': ['get', 'opacity'],
          },
        });
        map.addLayer({
          id: 'unified-routes-line',
          type: 'line',
          source: 'unified-routes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['get', 'width'],
            'line-opacity': ['get', 'opacity'],
          },
        });
        map.on('click', 'unified-routes-line', (e) => {
          const id = e.features?.[0]?.properties?.routeId;
          if (typeof id === 'string') setSelectedRouteId(id);
        });
        map.on('mouseenter', 'unified-routes-line', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'unified-routes-line', () => {
          map.getCanvas().style.cursor = '';
        });
      }

      if (selectedRoute && !focusedStopId) {
        fitActive();
      }
    };

    if (map.isStyleLoaded()) apply();
    else map.once('load', apply);
  }, [routes, selectedRoute?.id, selectedRoute?.days, prefs.showDaySegments, prefs.mapStyle, focusedDayNumber]);

  // Markers for origin, destination, numbered stops, hotels & rest stops
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (!selectedRoute || !plan) return;

    const addPin = (lng: number, lat: number, html: string, content: HTMLElement | string) => {
      const el = document.createElement('div');
      el.innerHTML = html;
      const popup = new maplibregl.Popup({ offset: 18 });
      if (typeof content === 'string') popup.setHTML(content);
      else popup.setDOMContent(content);
      markersRef.current.push(
        new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).setPopup(popup).addTo(map)
      );
    };

    addPin(
      plan.request.origin.lng,
      plan.request.origin.lat,
      `<div class="w-8 h-8 rounded-full bg-blue-600 border-[3px] border-white shadow-lg flex items-center justify-center text-white text-[11px] font-extrabold">A</div>`,
      `<div class="text-xs font-bold">Start: ${escHtml(plan.request.origin.name)}</div>`
    );

    addPin(
      plan.request.destination.lng,
      plan.request.destination.lat,
      `<div class="w-8 h-8 rounded-full bg-rose-600 border-[3px] border-white shadow-lg flex items-center justify-center text-white text-[11px] font-extrabold">B</div>`,
      `<div class="text-xs font-bold">Destination: ${escHtml(plan.request.destination.name)}</div>`
    );

    const selectedIds = selectedRoute.selectedAttractions.map((p) => p.id);
    const selectedSet = new Set(selectedIds);

    if (layerMode === 'all' || layerMode === 'attractions') {
      selectedRoute.attractions.slice(0, 24).forEach((p) => {
        const order = selectedIds.indexOf(p.id);
        const isSel = order !== -1;
        const wx = weatherByStopId.get(p.id);

        const dom = document.createElement('div');
        dom.className = 'text-xs space-y-1.5 min-w-[190px]';
        dom.innerHTML = `
          <div class="font-extrabold">${escHtml(p.name)}</div>
          <div class="text-[11px] opacity-75">${escHtml(p.category.replace('_', ' '))} · ${escHtml(formatDist(p.detourKm, prefs.distanceUnit))} detour · ★ ${p.rating.toFixed(1)}</div>
          ${wx ? `<div class="text-[11px] font-semibold text-sky-700">${escHtml(wx.condition)} · ${escHtml(formatTemp(wx.highF, prefs.tempUnit))}/${escHtml(formatTemp(wx.lowF, prefs.tempUnit))}</div>` : ''}
          <div class="text-[10px] opacity-60">${p.dataOrigin === 'verified_osm' ? 'Verified OSM' : 'Estimated'} · Score ${p.relevanceScore}</div>
        `;
        const btn = document.createElement('button');
        btn.className = `w-full mt-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white cursor-pointer ${isSel ? 'bg-rose-600' : 'bg-blue-600'}`;
        btn.textContent = isSel ? 'Remove stop' : '+ Add to route';
        btn.onclick = () => togglePoi(p.id);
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

    if (layerMode === 'all' || layerMode === 'hotels') {
      selectedRoute.days.forEach((d) => {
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
  }, [selectedRoute, plan, layerMode, weatherByStopId, focusedStopId, prefs.distanceUnit, prefs.tempUnit]);

  // Focus selected stop from left rail
  useEffect(() => {
    if (!focusedStopId || !selectedRoute || !mapRef.current) return;
    const poi = selectedRoute.attractions.find((p) => p.id === focusedStopId);
    if (poi) {
      mapRef.current.flyTo({ center: [poi.lng, poi.lat], zoom: Math.max(mapRef.current.getZoom(), 10.5), duration: 600 });
    }
  }, [focusedStopId]);

  // DrivePlanner-style "Without stays" vs "With stays" arrival math
  const startMin = parseHHMM(request.startTime);
  const nights = selectedRoute ? Math.max(0, selectedRoute.days.length - 1) : 0;
  const nonstopTotalMin = selectedRoute
    ? selectedRoute.durationMin + selectedRoute.selectedAttractions.reduce((s, p) => s + p.visitDurationMin, 0)
    : 0;
  const lastDay = selectedRoute?.days[selectedRoute.days.length - 1];
  const withStaysTotalMin = selectedRoute && lastDay
    ? nights * 1440 + Math.max(0, parseHHMM(lastDay.endTime) - startMin)
    : nonstopTotalMin;

  return (
    <div className="relative w-full h-full bg-slate-200 overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left Map Filter Chips */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 pointer-events-auto">
        {selectedRoute && (
          <>
            <button
              type="button"
              onClick={() => updatePrefs({ showDaySegments: !prefs.showDaySegments })}
              className={`h-8 px-3 rounded-full text-[11px] font-bold backdrop-blur-md border shadow-sm cursor-pointer transition-colors ${
                prefs.showDaySegments
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white/95 text-slate-700 border-slate-200'
              }`}
            >
              Day Colors
            </button>

            <button
              type="button"
              onClick={() => setLayerMode((m) => (m === 'attractions' ? 'all' : 'attractions'))}
              className={`h-8 px-3 rounded-full text-[11px] font-bold backdrop-blur-md border shadow-sm flex items-center gap-1 cursor-pointer transition-colors ${
                layerMode === 'attractions'
                  ? 'bg-violet-600 text-white border-violet-600'
                  : 'bg-white/95 text-slate-700 border-slate-200'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-violet-500" style={layerMode === 'attractions' ? { color: 'white' } : undefined} />
              <span>Sights ({selectedRoute.attractions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setLayerMode((m) => (m === 'hotels' ? 'all' : 'hotels'))}
              className={`h-8 px-3 rounded-full text-[11px] font-bold backdrop-blur-md border shadow-sm flex items-center gap-1 cursor-pointer transition-colors ${
                layerMode === 'hotels'
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white/95 text-slate-700 border-slate-200'
              }`}
            >
              <BedDouble className="w-3.5 h-3.5 text-amber-500" style={layerMode === 'hotels' ? { color: 'white' } : undefined} />
              <span>Hotels ({nights})</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={fitActive}
          disabled={!selectedRoute}
          className="h-8 px-2.5 rounded-full bg-white/95 hover:bg-white disabled:opacity-40 backdrop-blur-md border border-slate-200 shadow-sm text-[11px] font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
        >
          <Maximize2 className="w-3 h-3" />
          <span className="hidden sm:inline">Fit</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setStyleOpen((v) => !v)}
            className="h-8 w-8 rounded-full bg-white/95 hover:bg-white backdrop-blur-md border border-slate-200 shadow-sm text-slate-700 flex items-center justify-center cursor-pointer"
            title="Map style"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
          {styleOpen && (
            <div className="absolute left-0 top-10 w-40 p-1 rounded-xl bg-white border border-slate-200 shadow-xl z-30">
              {STYLE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    updatePrefs({ mapStyle: id });
                    setStyleOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer ${
                    prefs.mapStyle === id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {id.replace('navigation-', '')}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Empty Map Gentle Hint (no pre-fixed route!) */}
      {!selectedRoute && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 pointer-events-none hidden sm:block">
          <div className="px-4 py-2 rounded-full bg-slate-950/82 backdrop-blur-md text-white text-xs font-semibold shadow-xl border border-white/10">
            Enter From &amp; To or choose a starter corridor to generate optimized routes
          </div>
        </div>
      )}

      {/* Signature DrivePlanner-style "Without stays" / "With stays" Arrival Summary Bar */}
      {selectedRoute && (
        <div className="absolute bottom-4 left-3 right-3 xl:right-auto z-25 pointer-events-auto">
          <div className="rounded-2xl bg-white/96 backdrop-blur-md border border-slate-200/90 shadow-2xl p-2.5 sm:px-4 sm:py-3 flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Car className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Without stays
                </div>
                <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                  {formatClock(startMin + nonstopTotalMin)}{' '}
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
                    Day {Math.floor((startMin + nonstopTotalMin) / 1440) + 1}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {formatDur(nonstopTotalMin)} · {formatDist(selectedRoute.distanceKm, prefs.distanceUnit)}
                </div>
              </div>
            </div>

            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Moon className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  With stays
                </div>
                <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                  {formatClock(startMin + withStaysTotalMin)}{' '}
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-bold">
                    Day {selectedRoute.days.length}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {nights === 0 ? 'No stay needed' : `${nights} night${nights > 1 ? 's' : ''}`} · {selectedRoute.fatigueRisk} fatigue
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => setTab('itinerary')}
                className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Itinerary</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={sendToLiveNav}
                className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                title="Start turn-by-turn navigation simulation"
              >
                <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Go</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
