import React, { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { PlannerResponse, RoutePlanOption } from '../../types/planner';
import { MAP_STYLES } from '../../constants/mapStyles';
import { formatMin, formatMoney } from './usePlannerStore';
import {
  Navigation,
  Calendar,
  Maximize2,
  Layers,
} from 'lucide-react';

if (typeof window !== 'undefined' && typeof maplibregl.setWorkerUrl === 'function') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
}

interface Props {
  plan: PlannerResponse;
  routes: RoutePlanOption[];
  selectedRoute: RoutePlanOption;
  onSelectRoute: (id: string) => void;
  onTogglePoi: (poiId: string) => void;
  onSendToLiveNav: () => void;
  onOpenDayPlanner: () => void;
}

const DAY_COLORS = ['#0d9488', '#d97706', '#4f46e5', '#e11d48', '#059669', '#7c3aed'];

export const PlannerMapPage: React.FC<Props> = ({
  plan,
  routes,
  selectedRoute,
  onSelectRoute,
  onTogglePoi,
  onSendToLiveNav,
  onOpenDayPlanner,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [showDaySegments, setShowDaySegments] = useState(true);
  const [showLayer, setShowLayer] = useState<'all' | 'attractions' | 'hotels'>('all');
  const [mapStyleId, setMapStyleId] = useState<'streets' | 'voyager' | 'terrain' | 'navigation-dark'>('streets');

  const fitSelectedRoute = () => {
    const map = mapRef.current;
    if (!map || selectedRoute.geometry.length < 2) return;
    const bounds = selectedRoute.geometry.reduce(
      (b, c) => b.extend(c),
      new maplibregl.LngLatBounds(selectedRoute.geometry[0], selectedRoute.geometry[0])
    );
    map.fitBounds(bounds, { padding: 64, maxZoom: 12, duration: 650 });
  };

  useEffect(() => {
    if (!containerRef.current) return;
    const def = MAP_STYLES.find((s) => s.id === mapStyleId) || MAP_STYLES[0];
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: def.styleUrl as any,
      center: [plan.request.origin.lng, plan.request.origin.lat],
      zoom: 6,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl(), 'bottom-right');

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [mapStyleId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const draw = () => {
      const features: Array<{ type: 'Feature'; properties: Record<string, any>; geometry: { type: 'LineString'; coordinates: [number, number][] } }> = [];

      // Unselected alternatives drawn dimly underneath
      routes.forEach((r) => {
        if (r.id === selectedRoute.id || r.geometry.length < 2) return;
        features.push({
          type: 'Feature',
          properties: { routeId: r.id, color: r.color, width: 3.5, opacity: 0.35 },
          geometry: { type: 'LineString', coordinates: r.geometry },
        });
      });

      // Selected route: daily segments or unified corridor color
      if (showDaySegments && selectedRoute.days.length > 1) {
        selectedRoute.days.forEach((d, idx) => {
          if (d.segmentCoordinates.length < 2) return;
          features.push({
            type: 'Feature',
            properties: { routeId: selectedRoute.id, color: DAY_COLORS[idx % DAY_COLORS.length], width: 6, opacity: 0.96 },
            geometry: { type: 'LineString', coordinates: d.segmentCoordinates },
          });
        });
      } else if (selectedRoute.geometry.length >= 2) {
        features.push({
          type: 'Feature',
          properties: { routeId: selectedRoute.id, color: selectedRoute.color, width: 6, opacity: 0.96 },
          geometry: { type: 'LineString', coordinates: selectedRoute.geometry },
        });
      }

      const fc = { type: 'FeatureCollection' as const, features };
      const existing = map.getSource('planner-routes') as maplibregl.GeoJSONSource | undefined;
      if (existing) {
        existing.setData(fc);
      } else {
        map.addSource('planner-routes', { type: 'geojson', data: fc });
        map.addLayer({
          id: 'planner-routes-line',
          type: 'line',
          source: 'planner-routes',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['get', 'width'],
            'line-opacity': ['get', 'opacity'],
          },
        });
        map.on('click', 'planner-routes-line', (e) => {
          const id = e.features?.[0]?.properties?.routeId;
          if (typeof id === 'string') onSelectRoute(id);
        });
        map.on('mouseenter', 'planner-routes-line', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'planner-routes-line', () => {
          map.getCanvas().style.cursor = '';
        });
      }
      fitSelectedRoute();
    };

    if (map.isStyleLoaded()) draw();
    else map.once('load', draw);
  }, [routes, selectedRoute.id, selectedRoute.days, showDaySegments, mapStyleId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const addMarker = (lng: number, lat: number, html: string, popupDom: HTMLElement | string) => {
      const el = document.createElement('div');
      el.innerHTML = html;
      const popup = new maplibregl.Popup({ offset: 18 });
      if (typeof popupDom === 'string') popup.setHTML(popupDom);
      else popup.setDOMContent(popupDom);
      const m = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).setPopup(popup).addTo(map);
      markersRef.current.push(m);
    };

    // Origin & Destination
    addMarker(
      plan.request.origin.lng,
      plan.request.origin.lat,
      `<div class="w-8 h-8 rounded-full bg-emerald-600 border-2 border-white shadow-lg flex items-center justify-center text-white text-xs font-extrabold cursor-pointer">S</div>`,
      `<div class="text-xs font-bold">Start: ${plan.request.origin.name}</div>`
    );
    addMarker(
      plan.request.destination.lng,
      plan.request.destination.lat,
      `<div class="w-8 h-8 rounded-full bg-rose-600 border-2 border-white shadow-lg flex items-center justify-center text-white text-xs font-extrabold cursor-pointer">D</div>`,
      `<div class="text-xs font-bold">Destination: ${plan.request.destination.name}</div>`
    );

    const selectedSet = new Set(selectedRoute.selectedAttractions.map((p) => p.id));

    if (showLayer === 'all' || showLayer === 'attractions') {
      selectedRoute.attractions.slice(0, 20).forEach((p) => {
        const isSel = selectedSet.has(p.id);
        const box = document.createElement('div');
        box.className = 'text-xs space-y-1.5 min-w-[180px]';
        box.innerHTML = `
          <div class="font-extrabold">${p.name}</div>
          <div class="text-[11px] opacity-75">${p.category.replace('_', ' ')} · ${p.detourKm}km detour · ★ ${p.rating.toFixed(1)}</div>
          <div class="text-[10px] opacity-60">${p.dataOrigin === 'verified_osm' ? 'Verified OSM' : 'Estimated'} · Score ${p.relevanceScore}</div>
        `;
        const btn = document.createElement('button');
        btn.className = `w-full mt-1 px-2 py-1 rounded-lg text-[11px] font-bold text-white cursor-pointer ${isSel ? 'bg-rose-600' : 'bg-indigo-600'}`;
        btn.textContent = isSel ? 'Remove Stop' : '+ Add Stop';
        btn.onclick = () => onTogglePoi(p.id);
        box.appendChild(btn);

        addMarker(
          p.lng,
          p.lat,
          `<div class="${isSel ? 'w-7 h-7 bg-violet-600 ring-2 ring-violet-300' : 'w-5 h-5 bg-slate-500/85'} rounded-full border-2 border-white shadow flex items-center justify-center text-white text-[9px] font-bold cursor-pointer">${isSel ? '★' : '·'}</div>`,
          box
        );
      });
    }

    if (showLayer === 'all' || showLayer === 'hotels') {
      selectedRoute.days.forEach((d) => {
        if (!d.overnightHub) return;
        addMarker(
          d.overnightHub.lng,
          d.overnightHub.lat,
          `<div class="px-2 py-0.5 rounded-full bg-indigo-700 border-2 border-white shadow-lg text-white text-[10px] font-bold cursor-pointer">H · D${d.dayNumber}</div>`,
          `<div class="text-xs space-y-1">
            <div class="font-extrabold">Overnight: ${d.overnightHub.city}</div>
            <div class="text-[11px] opacity-75">End of Day ${d.dayNumber} · Availability not verified</div>
          </div>`
        );
      });
    }

    if (showLayer === 'all') {
      selectedRoute.restStops.forEach((rs) => {
        addMarker(
          rs.lng,
          rs.lat,
          `<div class="w-5 h-5 rounded-md bg-teal-600 border border-white shadow flex items-center justify-center text-white text-[9px] font-bold cursor-pointer">R</div>`,
          `<div class="text-xs"><div class="font-bold">${rs.name}</div><div class="text-[10px] opacity-75">Rest break near km ${rs.atKm}</div></div>`
        );
      });
    }
  }, [selectedRoute, showLayer, plan.request]);

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* Left Route Switcher Rail */}
      <div className="w-full lg:w-80 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col min-h-0 shrink-0 max-h-[42%] lg:max-h-full">
        <div className="p-3.5 border-b border-slate-100">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Select Corridor
          </div>
          <div className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
            {plan.request.origin.name} → {plan.request.destination.name}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {routes.map((r) => {
            const active = r.id === selectedRoute.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectRoute(r.id)}
                className={`w-full text-left p-3 rounded-xl border-2 transition-all cursor-pointer ${
                  active ? 'border-slate-900 bg-slate-50 shadow-xs' : 'border-slate-200/70 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-extrabold text-xs text-slate-900">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                    {r.name}
                  </span>
                  <span className="text-[10px] font-bold text-indigo-700 tabular-nums">{r.weightedScore}/100</span>
                </div>
                <div className="text-[11px] text-slate-600 mt-1 tabular-nums">
                  {r.distanceKm} km · {formatMin(r.durationMin)} · {r.selectedAttractions.length} stops · {formatMoney(r.costBreakdown.total, r.costBreakdown.currency)}
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-slate-100 space-y-1.5">
          <button
            type="button"
            onClick={onOpenDayPlanner}
            className="w-full h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>Open Day Planner</span>
          </button>
          <button
            type="button"
            onClick={onSendToLiveNav}
            className="w-full h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Send to Live Turn-by-Turn</span>
          </button>
        </div>
      </div>

      {/* Main Map Area */}
      <div className="relative flex-1 min-h-0">
        <div ref={containerRef} className="w-full h-full" />

        {/* Map Filter Controls */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowDaySegments((v) => !v)}
            className={`h-8 px-2.5 rounded-xl text-[11px] font-bold backdrop-blur-md border shadow-sm cursor-pointer ${
              showDaySegments ? 'bg-slate-900 text-white border-slate-900' : 'bg-white/92 text-slate-700 border-slate-200'
            }`}
          >
            Day Segments
          </button>
          {(['all', 'attractions', 'hotels'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setShowLayer(m)}
              className={`h-8 px-2.5 rounded-xl text-[11px] font-bold capitalize backdrop-blur-md border shadow-sm cursor-pointer ${
                showLayer === m ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white/92 text-slate-700 border-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={fitSelectedRoute}
            className="h-8 px-2.5 rounded-xl bg-white/92 hover:bg-white border border-slate-200 shadow-sm text-[11px] font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fit
          </button>
          <button
            type="button"
            onClick={() => setMapStyleId((s) => (s === 'streets' ? 'terrain' : s === 'terrain' ? 'navigation-dark' : 'streets'))}
            className="h-8 w-8 rounded-xl bg-white/92 hover:bg-white border border-slate-200 shadow-sm text-slate-700 flex items-center justify-center cursor-pointer"
            title="Cycle map style"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
