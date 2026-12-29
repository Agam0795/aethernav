import { Router } from 'express';
import type { Coordinates as Point } from '../src/types/navigation.js';
import { cities, closest, distance, pointAt, type Place, type Road } from '../src/components/Drive/plan.js';

export const drive = Router();
const headers = { Accept: 'application/json', 'User-Agent': 'AetherNav-DrivePlanner/1.0' };
const cache = new Map<string, { expires: number; data: unknown }>();
function remember(key: string, data: unknown) {
  if (cache.size >= 80) cache.delete(cache.keys().next().value!);
  cache.set(key, { expires: Date.now() + 30 * 60_000, data });
}
drive.use((req, res, next) => {
  const hit = cache.get(req.url);
  if (hit && hit.expires > Date.now()) res.json(hit.data);
  else next();
});

type Leg = { summary: string; annotation: { duration: number[] } };
type Route = { geometry: { coordinates: Point[] }; duration: number; distance: number; legs: Leg[] };

function normalize(route: Route): Road {
  const points = route.geometry.coordinates;
  const times = [0], viaTimes: number[] = [], path = [points[0]];
  // Retain the time on each road segment while bounding the overview payload.
  const stride = Math.max(1, Math.ceil(points.length / 4500));
  let t = 0, i = 0;
  for (const leg of route.legs) {
    for (const seconds of leg.annotation.duration) {
      t += seconds;
      i++;
      if (i % stride === 0 || i === points.length - 1) {
        path.push(points[i]);
        times.push(t / 60);
      }
    }
    viaTimes.push(t / 60);
  }
  if (i !== points.length - 1 || !t) throw Error('No road geometry');
  viaTimes.pop();
  // OSRM's total also includes turn costs omitted from edge annotations.
  const minutes = Math.max(1, Math.round(route.duration / 60));
  const scale = minutes / (t / 60);
  return { path, times: times.map(n => +(n * scale).toFixed(3)), minutes,
    viaTimes: viaTimes.map(n => Math.round(n * scale)),
    km: +((route.distance / 1000).toFixed(1)), via: route.legs[0].summary || 'Main roads' };
}

async function roads(points: Point[], alternatives: boolean): Promise<Road[]> {
  const coords = points.map(p => p.join(',')).join(';');
  const query = '/route/v1/driving/' + coords + '?overview=full&geometries=geojson&alternatives=' +
    (alternatives ? '3' : 'false') + '&annotations=duration,distance&steps=true';
  for (const host of ['https://router.project-osrm.org', 'https://routing.openstreetmap.de/routed-car']) {
    try {
      const r = await fetch(host + query, { headers, signal: AbortSignal.timeout(8500) });
      if (!r.ok) continue;
      const data = await r.json();
      if (data.code === 'Ok' && data.waypoints.every((w: {distance: number}) => w.distance < 5000))
        return data.routes.map(normalize);
    } catch { /* Try the secondary road service. */ }
  }
  return [];
}

async function nearby([lng,lat]: Point, kind: 'town'|'hotel'|'sight'): Promise<Place[]> {
  const tags = {
    town: ['place:town','place:city'],
    hotel: ['tourism:hotel','tourism:motel','tourism:guest_house'],
    sight: ['tourism:attraction','tourism:museum','tourism:viewpoint','historic:castle','historic:monument']
  };
  const url = new URL('https://photon.komoot.io/reverse');
  url.search = new URLSearchParams({lon: lng.toFixed(5), lat: lat.toFixed(5), radius: kind === 'town' ? '45' : '25', limit:'25', lang:'en'}).toString();
  tags[kind].forEach(tag => url.searchParams.append('osm_tag', tag));
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(4500) });
    const data = await r.json();
    const features: {properties: Record<string,string>, geometry: {coordinates: Point}}[] = data.features;
    return features.filter(f => f.properties.name && tags[kind].includes(f.properties.osm_key + ':' + f.properties.osm_value))
      .map(f => ({name: f.properties.name, region: f.properties.city || f.properties.county, coordinates: f.geometry.coordinates}));
  } catch { return []; }
}

function valid(p: Point) {
  return p.length === 2 && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
}

drive.get('/routes', async (req, res) => {
  const points = String(req.query.coords).split(';').map(s => s.split(',').map(Number) as Point);
  if (points.length < 2 || points.length > 16 || !points.every(valid)) return res.sendStatus(400);
  const options = await roads(points, points.length === 2);
  if (!options.length) return res.status(502).json({error:'No road route available. Check your places or try again.'});
  options.sort((a,b) => a.minutes - b.minutes);
  if (points.length === 2) {
    const [a,b] = points;
    const primary = options[0];
    const direct = distance(a,b);
    // Prefer a real intermediate town off the main road for a distinct sightseeing option.
    if (options.length < 3 && direct > 20) {
      const candidates = cities.filter(c => {
        const x = distance(a,c.coordinates), y = distance(b,c.coordinates);
        return Math.min(x,y) > direct * .22 && x+y < direct * 1.24 &&
          options.every(r => closest(r,c).away > Math.min(55,direct*.09));
      });
      let via: Place | undefined = candidates.sort((p,q) => Math.abs(distance(a,p.coordinates)-distance(b,p.coordinates)) -
        Math.abs(distance(a,q.coordinates)-distance(b,q.coordinates)))[0];
      if (!via && options.length === 1) {
        const mid = pointAt(primary, primary.minutes/2);
        via = (await nearby(mid,'town')).find(c => closest(primary,c).away > Math.min(direct*.06,8) &&
          distance(a,c.coordinates)+distance(b,c.coordinates) < direct*1.25);
      }
      if (via) {
        const extra = (await roads([a,via.coordinates,b],false))[0];
        if (extra && extra.minutes < primary.minutes * 1.65)
          options.push({ ...extra, via: via.name === 'Panaji' ? 'Goa' : via.name });
      }
    }
    for (const option of options) {
      if (option.viaTimes.length) continue;
      const near = cities.map(c => closest(option,c)).filter(c => c.away < 20 && c.at > option.minutes*.2 && c.at < option.minutes*.8);
      const city = near.sort((p,q) => Math.abs(p.at/option.minutes-.5)-Math.abs(q.at/option.minutes-.5))[0];
      if (city) option.via = city.name;
    }
  }
  const result = options.sort((a,b) => a.minutes-b.minutes).slice(0,3);
  remember(req.url, result);
  res.json(result);
});

drive.get('/nearby', async (req,res) => {
  const p: Point = [Number(req.query.lng), Number(req.query.lat)];
  if (!valid(p)) return res.sendStatus(400);
  const kind = req.query.kind === 'hotel' ? 'hotel' : 'sight';
  const places = await nearby(p,kind);
  const results = places.map(place => ({ ...place, away: distance(p,place.coordinates) }))
    .filter(place => place.away <= 25).sort((a,b) => a.away-b.away).slice(0,8);
  if (results.length) remember(req.url,results);
  res.json(results);
});

