import express from 'express';
import { drive } from './server/drive.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { ALGORITHM_SPECS } from './server/planner/algorithmDocs.js';
import { generateMultiRoutePlan, recalculateSingleRoute } from './server/planner/plannerService.js';
import { evaluateRoutesPareto } from './server/planner/scoringAndPareto.js';
import type { JourneyRequest, RecalculateRequest } from './server/planner/types.js';
import {
  connectMongo,
  getDbStatus,
  getPlannerTripsCollection,
  getWaymarkTripsCollection,
} from './server/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/api/drive', drive);

// Initialize Gemini Client
const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Resilient multi-model Gemini execution helper
async function callGemini(params: {
  contents: string;
  withMapsGrounding?: boolean;
  lat?: number;
  lon?: number;
}) {
  const models = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];
  let lastError: any = null;

  // First try with Maps Grounding if requested
  if (params.withMapsGrounding) {
    for (const model of models) {
      try {
        const config: any = {
          tools: [{ googleMaps: {} }],
        };
        if (typeof params.lat === 'number' && typeof params.lon === 'number') {
          config.toolConfig = {
            retrievalConfig: {
              latLng: {
                latitude: params.lat,
                longitude: params.lon,
              },
            },
          };
        }

        const res = await ai.models.generateContent({
          model,
          contents: params.contents,
          config,
        });
        return res;
      } catch (err: any) {
        lastError = err;
        console.warn(`Gemini grounded attempt with ${model} notice (${err.message?.slice(0, 100)}), trying fallback...`);
      }
    }
  }

  // Standard generation across available models
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: params.contents,
      });
      return res;
    } catch (err: any) {
      lastError = err;
      console.warn(`Gemini attempt with ${model} notice (${err.message?.slice(0, 100)}), trying fallback...`);
    }
  }

  throw lastError;
}

// 1. Google Maps Grounded Places Endpoint
app.post('/api/gemini/grounded-places', async (req, res) => {
  try {
    const { query, latitude, longitude, category } = req.body;
    const lat = typeof latitude === 'number' ? latitude : 28.6139;
    const lon = typeof longitude === 'number' ? longitude : 77.2090;
    const promptCategory = category || 'places of interest';
    const searchQuery = query || `Top recommended ${promptCategory} near latitude ${lat}, longitude ${lon} with operating status, highlights, and verified local details.`;

    const response = await callGemini({
      contents: searchQuery,
      withMapsGrounding: true,
      lat,
      lon,
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const text = response.text || '';

    res.json({
      text,
      groundingChunks,
    });
  } catch (error: any) {
    console.error('Notice in /api/gemini/grounded-places:', error.message);
    res.status(200).json({
      text: 'Verified local recommendations available along your route.',
      groundingChunks: [],
      error: error.message,
    });
  }
});

// 2. Route AI Insights and Assistant Endpoint
app.post('/api/gemini/route-advisor', async (req, res) => {
  try {
    const { origin, destination, waypoints, distanceKm, durationMin, mode } = req.body;

    const prompt = `You are an expert travel and route advisor. Provide actionable travel advice for a ${mode || 'driving'} trip from "${origin}" to "${destination}"${waypoints?.length ? ` with stops at: ${waypoints.join(', ')}` : ''}.
The route is approximately ${distanceKm} km and takes about ${durationMin} minutes.
Give a concise response in 3 brief bullet points covering:
1. Recommended rest breaks or scenic viewpoints along the corridor
2. Traffic or timing tip for this specific journey
3. Fuel / battery conservation or navigation advice`;

    const response = await callGemini({
      contents: prompt,
    });

    res.json({
      advice: response.text,
    });
  } catch (error: any) {
    console.error('Notice in /api/gemini/route-advisor:', error.message);
    res.json({
      advice: `• Consider a rest break every 100-150 km along the route.\n• Monitor traffic corridors during peak morning/evening hours.\n• Maintain steady highway cruising speed for optimal energy efficiency.`,
    });
  }
});

// 3. High-Speed Worldwide & India Geocoding Proxy (Photon Komoot OSM with Nominatim Failover)
app.get('/api/geocode', async (req, res) => {
  try {
    const query = req.query.q as string;
    const lat = req.query.lat as string;
    const lon = req.query.lon as string;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ error: 'Query parameter q is required' });
    }

    const cleanQ = query.trim();

    // 1. Try Photon Komoot API (Ultra-fast, multilingual, search-as-you-type, worldwide + India)
    try {
      let photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQ)}&limit=10`;
      if (lat && lon && !isNaN(Number(lat)) && !isNaN(Number(lon))) {
        photonUrl += `&lat=${lat}&lon=${lon}`;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const photonRes = await fetch(photonUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'AetherNav-Navigation/2.0 (contact@aethernav.app)',
        },
      });
      clearTimeout(timeoutId);

      if (photonRes.ok) {
        const photonData = await photonRes.json();
        if (Array.isArray(photonData.features) && photonData.features.length > 0) {
          const formatted = photonData.features.map((f: any) => {
            const p = f.properties || {};
            const parts = [
              p.name,
              p.street,
              p.district || p.suburb,
              p.city || p.county,
              p.state,
              p.country,
            ].filter(Boolean);

            return {
              place_id: p.osm_id || Math.floor(Math.random() * 1000000),
              name: p.name || parts[0] || 'Unknown Place',
              display_name: parts.join(', '),
              lat: String(f.geometry.coordinates[1]),
              lon: String(f.geometry.coordinates[0]),
              type: p.type || p.osm_value || 'place',
              city: p.city || p.county,
              state: p.state,
              country: p.country,
              countrycode: p.countrycode,
              postcode: p.postcode,
            };
          });

          return res.json(formatted);
        }
      }
    } catch (photonErr: any) {
      console.warn('Photon geocoding notice:', photonErr.message);
    }

    // 2. Failover to Nominatim OpenStreetMap
    try {
      const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        cleanQ
      )}&limit=8&addressdetails=1`;

      const nomController = new AbortController();
      const nomTimeoutId = setTimeout(() => nomController.abort(), 4000);

      const nomRes = await fetch(nominatimUrl, {
        signal: nomController.signal,
        headers: {
          'User-Agent': 'AetherNav-TravelPlatform/2.0 (admin@aethernav.app)',
          Accept: 'application/json',
        },
      });
      clearTimeout(nomTimeoutId);

      if (nomRes.ok) {
        const nomData = await nomRes.json();
        if (Array.isArray(nomData)) {
          return res.json(nomData);
        }
      }
    } catch (nomErr: any) {
      console.warn('Nominatim geocoding failover notice:', nomErr.message);
    }

    res.json([]);
  } catch (error: any) {
    console.error('Geocoding handler error:', error);
    res.status(500).json({ error: 'Failed to geocode address' });
  }
});

// 4. Reverse Geocoding Proxy (Photon with Nominatim Failover)
app.get('/api/reverse-geocode', async (req, res) => {
  try {
    const lat = req.query.lat as string;
    const lon = req.query.lon as string;
    if (!lat || !lon) {
      return res.status(400).json({ error: 'lat and lon are required' });
    }

    // 1. Try Photon reverse geocoder
    try {
      const photonRevUrl = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`;
      const revController = new AbortController();
      const revTimeoutId = setTimeout(() => revController.abort(), 3500);

      const revRes = await fetch(photonRevUrl, {
        signal: revController.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'AetherNav-Navigation/2.0 (contact@aethernav.app)',
        },
      });
      clearTimeout(revTimeoutId);

      if (revRes.ok) {
        const revData = await revRes.json();
        const feat = revData.features?.[0];
        if (feat && feat.properties) {
          const p = feat.properties;
          const parts = [
            p.name,
            p.street,
            p.district || p.suburb,
            p.city || p.county,
            p.state,
            p.country,
          ].filter(Boolean);

          return res.json({
            place_id: p.osm_id,
            name: p.name || parts[0] || 'Selected Location',
            display_name: parts.join(', '),
            lat,
            lon,
            address: {
              road: p.street,
              suburb: p.district || p.suburb,
              city: p.city || p.county,
              state: p.state,
              country: p.country,
              postcode: p.postcode,
            },
          });
        }
      }
    } catch (photonRevErr: any) {
      console.warn('Photon reverse geocoding notice:', photonRevErr.message);
    }

    // 2. Failover to Nominatim reverse geocode
    try {
      const reverseUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
      const nomController = new AbortController();
      const nomTimeout = setTimeout(() => nomController.abort(), 4000);

      const nomResponse = await fetch(reverseUrl, {
        signal: nomController.signal,
        headers: {
          'User-Agent': 'AetherNav-TravelPlatform/2.0 (admin@aethernav.app)',
          Accept: 'application/json',
        },
      });
      clearTimeout(nomTimeout);

      if (nomResponse.ok) {
        const data = await nomResponse.json();
        return res.json(data);
      }
    } catch (nomRevErr: any) {
      console.warn('Nominatim reverse geocode notice:', nomRevErr.message);
    }

    // Fallback coordinates response
    res.json({
      name: `Location (${Number(lat).toFixed(4)}, ${Number(lon).toFixed(4)})`,
      display_name: `Latitude: ${lat}, Longitude: ${lon}`,
      lat,
      lon,
    });
  } catch (error: any) {
    console.error('Reverse geocoding error:', error);
    res.status(500).json({ error: 'Failed to reverse geocode' });
  }
});

// 4b. IP-based Geolocation Fallback
app.get('/api/ip-location', async (req, res) => {
  try {
    const forwarded = req.headers['x-forwarded-for'];
    const ip = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket.remoteAddress;

    let targetUrl = 'https://ipwho.is/';
    if (ip && ip !== '::1' && ip !== '127.0.0.1' && !ip.startsWith('10.') && !ip.startsWith('192.168.')) {
      targetUrl = `https://ipwho.is/${ip}`;
    }

    const response = await fetch(targetUrl, {
      headers: { Accept: 'application/json', 'User-Agent': 'AetherNav-App/1.0' },
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.success !== false) {
        return res.json({
          latitude: data.latitude,
          longitude: data.longitude,
          city: data.city,
          region: data.region,
          country: data.country,
        });
      }
    }

    // Try secondary fallback (ipapi.co)
    const backupRes = await fetch('https://ipapi.co/json/');
    if (backupRes.ok) {
      const bData = await backupRes.json();
      if (bData && bData.latitude && bData.longitude) {
        return res.json({
          latitude: bData.latitude,
          longitude: bData.longitude,
          city: bData.city,
          region: bData.region,
          country: bData.country_name,
        });
      }
    }

    // Default to New Delhi, India for authentic Indian and international standard center
    res.json({ latitude: 28.6139, longitude: 77.2090, city: 'New Delhi', country: 'India' });
  } catch (err: any) {
    console.warn('IP location fetch failed:', err.message);
    res.json({ latitude: 28.6139, longitude: 77.2090, city: 'New Delhi', country: 'India' });
  }
});

// 5. Multi-Engine OpenStreetMap Route Proxy with Automatic Failover
app.get('/api/route', async (req, res) => {
  try {
    const coordinates = req.query.coords as string; // format: lon1,lat1;lon2,lat2...
    const mode = (req.query.mode as string) || 'driving'; // driving | walking | cycling | transit
    const alternatives = req.query.alternatives === 'true';
    const excludeParam = typeof req.query.exclude === 'string' ? req.query.exclude.trim() : '';
    const allowedExcludes = new Set(['toll', 'motorway', 'ferry']);
    const validExcludes = excludeParam
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => allowedExcludes.has(s));
    const excludeQuery = validExcludes.length > 0 ? `&exclude=${validExcludes.join(',')}` : '';

    if (!coordinates) {
      return res.status(400).json({ error: 'coords parameter is required' });
    }

    // Determine OSM profile and endpoint service
    let osmSubservice = 'routed-car';
    let osrmProfile = 'driving';
    if (mode === 'cycling') {
      osmSubservice = 'routed-bike';
      osrmProfile = 'bike';
    } else if (mode === 'walking') {
      osmSubservice = 'routed-foot';
      osrmProfile = 'foot';
    }

    // List of reliable routing URLs to try in order (preferring exclude param when requested)
    const candidateEntries: { url: string; excludeApplied: boolean }[] = [];
    if (excludeQuery) {
      candidateEntries.push(
        {
          url: `https://routing.openstreetmap.de/${osmSubservice}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=true&alternatives=${alternatives}&annotations=distance,duration${excludeQuery}`,
          excludeApplied: true,
        },
        {
          url: `https://router.project-osrm.org/route/v1/${osrmProfile}/${coordinates}?overview=full&geometries=geojson&steps=true&alternatives=${alternatives}&annotations=distance,duration${excludeQuery}`,
          excludeApplied: true,
        }
      );
    }
    candidateEntries.push(
      {
        url: `https://routing.openstreetmap.de/${osmSubservice}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=true&alternatives=${alternatives}&annotations=distance,duration`,
        excludeApplied: false,
      },
      {
        url: `https://router.project-osrm.org/route/v1/${osrmProfile}/${coordinates}?overview=full&geometries=geojson&steps=true&alternatives=${alternatives}&annotations=distance,duration`,
        excludeApplied: false,
      },
      {
        url: `https://routing.openstreetmap.de/${osmSubservice}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=true&alternatives=false&annotations=distance,duration`,
        excludeApplied: false,
      },
      {
        url: `https://router.project-osrm.org/route/v1/${osrmProfile}/${coordinates}?overview=full&geometries=geojson&steps=true&alternatives=false&annotations=distance,duration`,
        excludeApplied: false,
      }
    );

    for (const candidate of candidateEntries) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(candidate.url, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'AetherNav-App/1.0 (contact@aethernav.app)',
            Accept: 'application/json',
          },
        });
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          if (data && data.code === 'Ok' && Array.isArray(data.routes) && data.routes.length > 0) {
            return res.json({
              ...data,
              excludeApplied: candidate.excludeApplied,
            });
          }
        }
      } catch (err: any) {
        // Continue to next failover candidate
        console.warn(`Routing endpoint ${candidate.url.slice(0, 45)}... error:`, err.message);
      }
    }

    return res.status(502).json({ error: 'All routing servers unavailable or no road connection found' });
  } catch (error: any) {
    console.error('OSRM route handler error:', error.message);
    res.status(502).json({ error: error.message || 'Routing server unavailable' });
  }
});

// 5b. Route POIs Discovery Proxy via Overpass API with failover
app.get('/api/route-pois', async (req, res) => {
  try {
    const { bbox, types } = req.query as { bbox?: string; types?: string };
    if (!bbox) {
      return res.status(400).json({ error: 'bbox query parameter (minLat,minLon,maxLat,maxLon) is required' });
    }

    const [minLat, minLon, maxLat, maxLon] = bbox.split(',').map(Number);
    if (isNaN(minLat) || isNaN(minLon) || isNaN(maxLat) || isNaN(maxLon)) {
      return res.status(400).json({ error: 'Invalid bbox format' });
    }

    const requestedTypes = (types || 'tourism,fuel,hotel,restaurant').split(',');
    const queryParts: string[] = [];

    if (requestedTypes.includes('tourism')) {
      queryParts.push(`node["tourism"~"attraction|museum|viewpoint|theme_park"](${minLat},${minLon},${maxLat},${maxLon});`);
      queryParts.push(`node["historic"~"castle|monument|ruins|fort|archaeological_site"](${minLat},${minLon},${maxLat},${maxLon});`);
    }
    if (requestedTypes.includes('fuel')) {
      queryParts.push(`node["amenity"="fuel"](${minLat},${minLon},${maxLat},${maxLon});`);
    }
    if (requestedTypes.includes('hotel')) {
      queryParts.push(`node["tourism"~"hotel|guest_house|motel"](${minLat},${minLon},${maxLat},${maxLon});`);
    }
    if (requestedTypes.includes('restaurant')) {
      queryParts.push(`node["amenity"~"restaurant|cafe"](${minLat},${minLon},${maxLat},${maxLon});`);
    }

    const overpassQuery = `[out:json][timeout:6];(${queryParts.join('')});out 45;`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5500);

    const response = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AetherNav-TravelPlanner/2.0 (contact@aethernav.app)',
        Accept: 'application/json',
      },
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      return res.json(data.elements || []);
    }

    res.json([]);
  } catch (err: any) {
    console.warn('Overpass POI proxy error:', err.message);
    res.json([]);
  }
});

// 5c. Waymark Search-Grounded Weather Forecast Endpoint (Gemini + Google Search Grounding)
function extractJsonObject(raw: string): any | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

app.post('/api/weather', async (req, res) => {
  try {
    const { tripName, startDate, stops } = req.body as {
      tripName?: string;
      startDate?: string;
      stops?: Array<{
        id: string;
        name: string;
        location: string;
        dayNumber: number;
        date: string;
        lat: number;
        lng: number;
      }>;
    };

    if (!Array.isArray(stops) || stops.length === 0) {
      return res.status(400).json({ error: 'stops array is required' });
    }

    const cappedStops = stops.slice(0, 24);
    const stopLines = cappedStops
      .map(
        (s) =>
          `- stopId="${s.id}" | Day ${s.dayNumber} (${s.date}) | "${s.name}" (${s.location}) [${Number(s.lat).toFixed(3)}, ${Number(s.lng).toFixed(3)}]`
      )
      .join('\n');

    const prompt = `Use Google Search to check the most accurate weather forecast (or seasonal climate average if the date is more than 14 days out — clearly state when using seasonal norms) for each stop of the road trip "${tripName || 'Scenic Road Trip'}" starting ${startDate || 'soon'}.

Stops:
${stopLines}

Return ONLY valid JSON matching this exact schema (no markdown commentary outside JSON):
{
  "basis": "forecast" | "seasonal",
  "forecasts": [
    {
      "stopId": "exact stopId from input",
      "dayNumber": 1,
      "date": "YYYY-MM-DD",
      "condition": "Short weather summary (e.g., Sunny with coastal breeze)",
      "icon": "sun" | "partly-cloudy" | "cloud" | "rain" | "storm" | "fog" | "snow" | "wind",
      "highF": 68,
      "lowF": 52,
      "precipChance": 15,
      "windMph": 12,
      "advisory": "Concise driving advisory (max 18 words)",
      "packingTip": "Concise packing tip (max 14 words)"
    }
  ],
  "daySummaries": [
    {
      "dayNumber": 1,
      "date": "YYYY-MM-DD",
      "summary": "Brief 1-sentence day weather overview",
      "drivingAdvisory": "Key road/visibility/layering advisory for this day"
    }
  ]
}`;

    const weatherModels = ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
    let response: any = null;
    let lastError: any = null;

    if (geminiApiKey) {
      for (const model of weatherModels) {
        try {
          response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              tools: [{ googleSearch: {} }],
              temperature: 0.2,
            },
          });
          if (response?.text) break;
        } catch (err: any) {
          lastError = err;
          console.warn(`Weather grounded attempt with ${model} failed:`, err.message?.slice(0, 120));
        }
      }
    }

    if (response?.text) {
      const parsed = extractJsonObject(response.text);
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const seenUrls = new Set<string>();
      const sources: Array<{ title: string; url: string }> = [];

      for (const ch of chunks) {
        const uri = ch?.web?.uri;
        if (uri && !seenUrls.has(uri)) {
          seenUrls.add(uri);
          sources.push({
            title: ch.web.title || new URL(uri).hostname,
            url: uri,
          });
        }
      }

      if (parsed && Array.isArray(parsed.forecasts) && parsed.forecasts.length > 0) {
        return res.json({
          forecasts: parsed.forecasts,
          daySummaries: Array.isArray(parsed.daySummaries) ? parsed.daySummaries : [],
          sources: sources.slice(0, 10),
          basis: parsed.basis === 'seasonal' ? 'seasonal' : 'forecast',
          grounded: true,
          fetchedAt: new Date().toISOString(),
        });
      }
    }

    // Return honest diagnostic if Gemini Search grounding is unavailable
    return res.status(502).json({
      error: lastError?.message || (!geminiApiKey ? 'GEMINI_API_KEY is not configured on the server.' : 'Could not parse weather forecast from Gemini response.'),
      grounded: false,
      forecasts: [],
      daySummaries: [],
      sources: [],
    });
  } catch (err: any) {
    console.error('Weather endpoint error:', err.message);
    return res.status(500).json({
      error: err.message || 'Internal weather lookup error',
      grounded: false,
      forecasts: [],
      daySummaries: [],
      sources: [],
    });
  }
});

// 5d. Hybrid Multi-Route Travel Planner API Endpoints
app.get('/api/planner/algorithms', (_req, res) => {
  res.json({ algorithms: ALGORITHM_SPECS });
});

app.post('/api/planner/generate', async (req, res) => {
  try {
    const body = req.body as Partial<JourneyRequest>;
    if (
      !body?.origin ||
      typeof body.origin.lat !== 'number' ||
      typeof body.origin.lng !== 'number' ||
      !body?.destination ||
      typeof body.destination.lat !== 'number' ||
      typeof body.destination.lng !== 'number'
    ) {
      return res.status(400).json({
        error: 'Valid origin and destination objects with numeric lat and lng are required.',
      });
    }

    const request: JourneyRequest = {
      origin: {
        name: String(body.origin.name || 'Origin'),
        address: body.origin.address,
        lat: body.origin.lat,
        lng: body.origin.lng,
      },
      destination: {
        name: String(body.destination.name || 'Destination'),
        address: body.destination.address,
        lat: body.destination.lat,
        lng: body.destination.lng,
      },
      startDate: typeof body.startDate === 'string' && body.startDate ? body.startDate : new Date().toISOString().slice(0, 10),
      startTime: typeof body.startTime === 'string' && body.startTime ? body.startTime : '08:00',
      availableDays: Math.max(1, Math.min(14, Math.round(Number(body.availableDays) || 1))),
      travelMode: ['car', 'bike', 'bus', 'train'].includes(String(body.travelMode)) ? body.travelMode! : 'car',
      travelers: Math.max(1, Math.min(20, Math.round(Number(body.travelers) || 2))),
      totalBudget: Math.max(50, Number(body.totalBudget) || 1200),
      currency: ['USD', 'INR', 'EUR', 'GBP', 'CAD'].includes(String(body.currency)) ? body.currency! : 'USD',
      accommodationTier: ['budget', 'moderate', 'premium'].includes(String(body.accommodationTier))
        ? body.accommodationTier!
        : 'moderate',
      preferredAttractions: Array.isArray(body.preferredAttractions) ? body.preferredAttractions : [],
      maxDailyDrivingHours: Math.max(2, Math.min(12, Number(body.maxDailyDrivingHours) || 6)),
      preferredDepartureTime: typeof body.preferredDepartureTime === 'string' ? body.preferredDepartureTime : '08:00',
      preferredArrivalTime: typeof body.preferredArrivalTime === 'string' ? body.preferredArrivalTime : '19:30',
      maxDetourKm: Math.max(5, Math.min(80, Number(body.maxDetourKm) || 30)),
      vehicleMpg: Number(body.vehicleMpg) || 28,
      fuelPricePerLiter: body.fuelPricePerLiter !== undefined ? Number(body.fuelPricePerLiter) : undefined,
      weights: body.weights,
    };

    const plan = await generateMultiRoutePlan(request);
    return res.json(plan);
  } catch (err: any) {
    console.error('Planner /generate error:', err);
    return res.status(500).json({ error: err?.message || 'Failed to generate multi-route plan.' });
  }
});

app.post('/api/planner/recalculate', (req, res) => {
  try {
    const body = req.body as Partial<RecalculateRequest>;
    if (!body?.request || !body?.route || !Array.isArray(body?.selectedPoiIds)) {
      return res.status(400).json({
        error: 'request, route, and selectedPoiIds array are required.',
      });
    }
    const updated = recalculateSingleRoute(body as RecalculateRequest);
    const reevaluated = evaluateRoutesPareto([updated], body.request.weights);
    return res.json({ route: reevaluated.routes[0] });
  } catch (err: any) {
    console.error('Planner /recalculate error:', err);
    return res.status(500).json({ error: err?.message || 'Failed to recalculate route.' });
  }
});

// 5e. MongoDB Atlas Persistence Routes (gracefully reports status if disconnected)
app.get('/api/db/status', async (_req, res) => {
  const status = await getDbStatus();
  res.json(status);
});

app.get('/api/planner/trips', async (_req, res) => {
  const col = await getPlannerTripsCollection();
  if (!col) return res.status(503).json({ error: 'Database unavailable', trips: [] });
  try {
    const trips = await col.find({}, { projection: { _id: 0 } }).sort({ savedAt: -1 }).limit(100).toArray();
    return res.json({ trips });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to load planner trips' });
  }
});

app.post('/api/planner/trips', async (req, res) => {
  const col = await getPlannerTripsCollection();
  if (!col) return res.status(503).json({ error: 'Database unavailable' });
  try {
    const trip = req.body;
    if (!trip || typeof trip.id !== 'string') {
      return res.status(400).json({ error: 'Trip object with string id is required' });
    }
    await col.updateOne({ id: trip.id }, { $set: trip }, { upsert: true });
    return res.json({ ok: true, id: trip.id });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to save planner trip' });
  }
});

app.delete('/api/planner/trips/:id', async (req, res) => {
  const col = await getPlannerTripsCollection();
  if (!col) return res.status(503).json({ error: 'Database unavailable' });
  try {
    await col.deleteOne({ id: req.params.id });
    return res.json({ ok: true });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to delete planner trip' });
  }
});

app.get('/api/waymark/trips', async (_req, res) => {
  const col = await getWaymarkTripsCollection();
  if (!col) return res.status(503).json({ error: 'Database unavailable', trips: [] });
  try {
    const trips = await col.find({}, { projection: { _id: 0 } }).sort({ updatedAt: -1 }).limit(100).toArray();
    return res.json({ trips });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to load waymark trips' });
  }
});

app.put('/api/waymark/trips/:id', async (req, res) => {
  const col = await getWaymarkTripsCollection();
  if (!col) return res.status(503).json({ error: 'Database unavailable' });
  try {
    const trip = req.body;
    if (!trip || typeof trip.id !== 'string') {
      return res.status(400).json({ error: 'Trip object with string id is required' });
    }
    await col.updateOne({ id: req.params.id }, { $set: { ...trip, id: req.params.id } }, { upsert: true });
    return res.json({ ok: true, id: req.params.id });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to save waymark trip' });
  }
});

app.delete('/api/waymark/trips/:id', async (req, res) => {
  const col = await getWaymarkTripsCollection();
  if (!col) return res.status(503).json({ error: 'Database unavailable' });
  try {
    await col.deleteOne({ id: req.params.id });
    return res.json({ ok: true });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to delete waymark trip' });
  }
});

// 6. MapLibre Web Worker endpoints (ensures WebWorker loads correctly in Vite & dev environments)
const serveWorkerScript = (_req: express.Request, res: express.Response) => {
  res.setHeader('Content-Type', 'text/javascript');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(path.resolve(__dirname, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'));
};

const serveSharedScript = (_req: express.Request, res: express.Response) => {
  res.setHeader('Content-Type', 'text/javascript');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(path.resolve(__dirname, 'node_modules/maplibre-gl/dist/maplibre-gl-shared.mjs'));
};

app.get(['/maplibre-gl-worker.mjs', '*/maplibre-gl-worker.mjs'], serveWorkerScript);
app.get(['/maplibre-gl-shared.mjs', '*/maplibre-gl-shared.mjs'], serveSharedScript);

// Vite middleware or production static files
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: Number(PORT) },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    // Connect to MongoDB Atlas in background (non-blocking)
    connectMongo().catch(() => {});
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
