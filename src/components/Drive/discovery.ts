import { useEffect, useMemo, useState } from 'react';
import { closest, distance, pointAt, type Place, type Road, type Visit } from './plan';
import type { Coordinates as Point } from '../../types/navigation';
import { detectTouristSpotsAlongRoute } from '../../services/travelPlannerService';

export type Sighting = Visit & { away: number };
export type Hotel = Place & { away: number };
const sights: Place[] = [
  ['Karla Caves',73.4706,18.7834], ['Shaniwar Wada',73.8553,18.5195],
  ['Bhigwan Bird Sanctuary',74.806,18.301], ['Gol Gumbaz',75.736,16.8303],
  ['Almatti Dam',75.887,16.332], ['Virupaksha Temple, Hampi',76.4601,15.335],
  ['Chitradurga Fort',76.398,14.215], ['Siddara Betta',77.211,13.487],
  ['Panhala Fort',74.111,16.812], ['Belagavi Fort',74.529,15.86],
  ['Unkal Lake',75.108,15.39], ['Murudeshwar Temple',74.484,14.094],
  ['Aguada Fort',73.773,15.493], ['Ratnadurg Fort',73.27,16.994],
  ['Sinhagad Fort',73.755,18.366], ['Shivneri Fort',73.86,19.2],
  ['Mysore Palace',76.655,12.305], ['Mehrangarh Fort',73.018,26.298],
  ['City Palace, Udaipur',73.683,24.576], ['Ellora Caves',75.179,20.025],
].map(([name,x,y]) => ({ name:String(name), coordinates:[+x,+y] }));

async function nearby([lng,lat]: Point, kind: string, signal: AbortSignal): Promise<Hotel[]> {
  try {
    const r = await fetch('/api/drive/nearby?' + new URLSearchParams({lng:String(lng),lat:String(lat),kind}), {signal});
    return r.ok ? await r.json() : [];
  } catch { return []; }
}

export function useHotels(point: Point) {
  const [hotels,set] = useState<Hotel[]>();
  useEffect(() => {
    const controller = new AbortController();
    set(undefined);
    nearby(point,'hotel',controller.signal).then(list => {
      if (!controller.signal.aborted) set(list.filter(h => !/\b(dhaba|daba|restaurant)\b/i.test(h.name)).slice(0,3));
    });
    return () => controller.abort();
  },[point]);
  return hotels;
}

export function useSights(road?: Road) {
  const [extra,set] = useState<{road:Road; places:Place[]}>();
  useEffect(() => {
    if (!road) return;
    const controller = new AbortController();
    const results: Place[] = [];
    async function load(r: Road) {
      const count = Math.min(5, Math.ceil(r.km/100));
      for (let i = 0; i < count; i++) {
        const found = await nearby(pointAt(r, r.minutes * (i + .5) / count),'sight',controller.signal);
        if (controller.signal.aborted) return;
        results.push(...found);
        set({road:r, places:[...results]});
      }
    }
    load(road);
    return () => controller.abort();
  },[road]);
  return useMemo(() => {
    if (!road) return [];
    const known = detectTouristSpotsAlongRoute(road.path,20);
    const list: Sighting[] = [];
    for (const place of [...sights,...known,...(extra?.road === road ? extra.places : [])]) {
      const p = closest(road,place);
      if (p.at <= 0 || p.at >= road.minutes || p.away > Math.min(22,Math.max(2,road.km*.12)) ||
        list.some(q => q.name === p.name || distance(q.coordinates,p.coordinates) < Math.min(18,road.km*.04))) continue;
      list.push({ ...p, minutes:60 });
    }
    return list.sort((a,b) => a.at - b.at);
  },[road,extra]);
}

export async function routes(points: Point[], signal?: AbortSignal): Promise<Road[]> {
  const r = await fetch('/api/drive/routes?coords=' + points.map(p=>p.join(',')).join(';'), {signal});
  if (!r.ok) throw Error('No road route available. Check the places or try again.');
  return r.json();
}

// Keep the selected corridor by routing through points on that road, even after adding visits.
export function waypoints(road: Road, visits: Place[]) {
  const list = visits.map(place => ({ ...closest(road,place), visit:true }));
  const anchors = road.viaTimes.length ? road.viaTimes : [.32,.62].map(f => road.minutes*f);
  for (const at of anchors) {
    if (list.every(v => Math.abs(v.at-at) > 8)) list.push({ name: '', at, coordinates:pointAt(road,at), away:0, visit:false });
  }
  return list.sort((a,b) => a.at-b.at);
}

export function mapLink(place: Place) {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place.name + ' ' + place.coordinates.slice().reverse().join(','));
}

export function hotelLink([lng,lat]: Point) {
  return 'https://www.google.com/maps/search/' + encodeURIComponent('hotels near ' + lat + ',' + lng) + '/@' + lat + ',' + lng + ',12z';
}
