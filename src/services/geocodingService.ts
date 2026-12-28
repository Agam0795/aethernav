import { LocationPoint, Coordinates } from '../types/navigation';

export const POPULAR_LOCATIONS: LocationPoint[] = [
  // --- India: Delhi NCR & North ---
  {
    id: 'ind-india-gate',
    name: 'India Gate & Kartavya Path',
    address: 'Kartavya Path, India Gate, New Delhi, Delhi 110001, India',
    coordinates: [77.2295, 28.6129],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Delhi',
    city: 'New Delhi',
  },
  {
    id: 'ind-connaught-place',
    name: 'Connaught Place (Rajiv Chowk)',
    address: 'Connaught Place Inner Circle, New Delhi, Delhi 110001, India',
    coordinates: [77.2194, 28.6318],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Delhi',
    city: 'New Delhi',
  },
  {
    id: 'ind-qutub-minar',
    name: 'Qutub Minar Archaeological Complex',
    address: 'Seth Sarai, Mehrauli, New Delhi, Delhi 110030, India',
    coordinates: [77.1855, 28.5244],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Delhi',
    city: 'New Delhi',
  },
  {
    id: 'ind-red-fort',
    name: 'Red Fort (Lal Qila)',
    address: 'Netaji Subhash Marg, Chandni Chowk, New Delhi, Delhi 110006, India',
    coordinates: [77.2410, 28.6562],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Delhi',
    city: 'New Delhi',
  },
  {
    id: 'ind-delhi-airport',
    name: 'Indira Gandhi International Airport (DEL)',
    address: 'Terminal 3, New Delhi, Delhi 110037, India',
    coordinates: [77.0869, 28.5562],
    category: 'transit',
    country: 'India',
    countrycode: 'IN',
    state: 'Delhi',
    city: 'New Delhi',
  },
  {
    id: 'ind-cyber-hub',
    name: 'Cyber Hub & DLF CyberCity',
    address: 'DLF Phase 2, Sector 24, Gurugram, Haryana 122002, India',
    coordinates: [77.0888, 28.4950],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Haryana',
    city: 'Gurugram',
  },

  // --- India: Agra & Rajasthan (Golden Triangle) ---
  {
    id: 'ind-taj-mahal',
    name: 'Taj Mahal & Mehtab Bagh',
    address: 'Dharmapuri, Forest Colony, Tajganj, Agra, Uttar Pradesh 282001, India',
    coordinates: [78.0421, 27.1751],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Uttar Pradesh',
    city: 'Agra',
  },
  {
    id: 'ind-hawa-mahal',
    name: 'Hawa Mahal (Palace of Winds)',
    address: 'Hawa Mahal Rd, Badi Choupad, J.D.A. Market, Pink City, Jaipur, Rajasthan 302002, India',
    coordinates: [75.8267, 26.9239],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Rajasthan',
    city: 'Jaipur',
  },
  {
    id: 'ind-amer-fort',
    name: 'Amer Fort (Amber Palace)',
    address: 'Devisinghpura, Amer, Jaipur, Rajasthan 302028, India',
    coordinates: [75.8513, 26.9855],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Rajasthan',
    city: 'Jaipur',
  },
  {
    id: 'ind-golden-temple',
    name: 'Sri Harmandir Sahib (Golden Temple)',
    address: 'Golden Temple Rd, Atta Mandi, Katra Ahluwalia, Amritsar, Punjab 143006, India',
    coordinates: [74.8765, 31.6200],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Punjab',
    city: 'Amritsar',
  },
  {
    id: 'ind-kashi-vishwanath',
    name: 'Kashi Vishwanath Temple & Dashashwamedh Ghat',
    address: 'Lahori Tola, Varanasi, Uttar Pradesh 221001, India',
    coordinates: [83.0107, 25.3109],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Uttar Pradesh',
    city: 'Varanasi',
  },

  // --- India: Mumbai & Maharashtra ---
  {
    id: 'ind-gateway-of-india',
    name: 'Gateway of India & Taj Mahal Palace',
    address: 'Apollo Bandar, Colaba, Mumbai, Maharashtra 400001, India',
    coordinates: [72.8347, 18.9220],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra',
    city: 'Mumbai',
  },
  {
    id: 'ind-marine-drive',
    name: "Marine Drive (Queen's Necklace)",
    address: 'Netaji Subhash Chandra Bose Road, Chowpatty, Mumbai, Maharashtra 400020, India',
    coordinates: [72.8233, 18.9426],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra',
    city: 'Mumbai',
  },
  {
    id: 'ind-bandra-worli',
    name: 'Bandra-Worli Sea Link & Bandstand',
    address: 'Bandra West, Mumbai, Maharashtra 400050, India',
    coordinates: [72.8198, 19.0330],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra',
    city: 'Mumbai',
  },
  {
    id: 'ind-csmt-station',
    name: 'Chhatrapati Shivaji Maharaj Terminus (CSMT)',
    address: 'Fort, Mumbai, Maharashtra 400001, India',
    coordinates: [72.8354, 18.9400],
    category: 'transit',
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra',
    city: 'Mumbai',
  },
  {
    id: 'ind-mumbai-airport',
    name: 'Chhatrapati Shivaji Maharaj International Airport (BOM)',
    address: 'Sahar, Andheri East, Mumbai, Maharashtra 400099, India',
    coordinates: [72.8656, 19.0896],
    category: 'transit',
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra',
    city: 'Mumbai',
  },
  {
    id: 'ind-pune-shaniwar-wada',
    name: 'Shaniwar Wada & FC Road',
    address: 'Shaniwar Peth, Pune, Maharashtra 411030, India',
    coordinates: [73.8553, 18.5196],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Maharashtra',
    city: 'Pune',
  },

  // --- India: Bengaluru & South ---
  {
    id: 'ind-vidhana-soudha',
    name: 'Vidhana Soudha & Cubbon Park',
    address: 'Sampangi Rama Nagara, Bengaluru, Karnataka 560001, India',
    coordinates: [77.5907, 12.9797],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Karnataka',
    city: 'Bengaluru',
  },
  {
    id: 'ind-mg-road-blr',
    name: 'MG Road & Brigade Road',
    address: 'Mahatma Gandhi Rd, Bengaluru, Karnataka 560001, India',
    coordinates: [77.6101, 12.9753],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Karnataka',
    city: 'Bengaluru',
  },
  {
    id: 'ind-blr-airport',
    name: 'Kempegowda International Airport (BLR)',
    address: 'KIAL Rd, Devanahalli, Bengaluru, Karnataka 560300, India',
    coordinates: [77.7064, 13.1986],
    category: 'transit',
    country: 'India',
    countrycode: 'IN',
    state: 'Karnataka',
    city: 'Bengaluru',
  },
  {
    id: 'ind-mysore-palace',
    name: 'Mysore Palace (Amba Vilas)',
    address: 'Sayyaji Rao Rd, Agrahara, Chamrajpura, Mysuru, Karnataka 570001, India',
    coordinates: [76.6552, 12.3051],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Karnataka',
    city: 'Mysuru',
  },
  {
    id: 'ind-charminar',
    name: 'Charminar & Laad Bazaar',
    address: 'Charminar Rd, Char Kaman, Ghansi Bazaar, Hyderabad, Telangana 500002, India',
    coordinates: [78.4747, 17.3616],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Telangana',
    city: 'Hyderabad',
  },
  {
    id: 'ind-hitec-city',
    name: 'HITEC City & Cyber Towers',
    address: 'Madhapur, Hyderabad, Telangana 500081, India',
    coordinates: [78.3772, 17.4474],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Telangana',
    city: 'Hyderabad',
  },
  {
    id: 'ind-marina-beach',
    name: 'Marina Beach & Santhome Cathedral',
    address: 'Kamarajar Salai, Triplicane, Chennai, Tamil Nadu 600005, India',
    coordinates: [80.2824, 13.0500],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Tamil Nadu',
    city: 'Chennai',
  },
  {
    id: 'ind-fort-kochi',
    name: 'Fort Kochi & Chinese Fishing Nets',
    address: 'Fort Kochi, Kochi, Kerala 682001, India',
    coordinates: [76.2427, 9.9658],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Kerala',
    city: 'Kochi',
  },
  {
    id: 'ind-goa-baga',
    name: 'Baga Beach & Calangute Coastline',
    address: 'Baga Beach, Calangute, North Goa, Goa 403516, India',
    coordinates: [73.7517, 15.5553],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'Goa',
    city: 'Goa',
  },

  // --- India: Kolkata & East ---
  {
    id: 'ind-victoria-memorial',
    name: 'Victoria Memorial & Maidan',
    address: '1 Queen Way, Maidan, Kolkata, West Bengal 700071, India',
    coordinates: [88.3426, 22.5448],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'West Bengal',
    city: 'Kolkata',
  },
  {
    id: 'ind-howrah-bridge',
    name: 'Howrah Bridge (Rabindra Setu)',
    address: 'Hooghly River, Howrah, Kolkata, West Bengal 700001, India',
    coordinates: [88.3468, 22.5851],
    category: 'attraction',
    country: 'India',
    countrycode: 'IN',
    state: 'West Bengal',
    city: 'Kolkata',
  },

  // --- Iconic Worldwide Landmarks ---
  {
    id: 'par-eiffel',
    name: 'Eiffel Tower',
    address: 'Champ de Mars, 5 Av. Anatole France, 75007 Paris, France',
    coordinates: [2.2945, 48.8584],
    category: 'attraction',
    country: 'France',
    countrycode: 'FR',
    city: 'Paris',
  },
  {
    id: 'lon-big-ben',
    name: 'Big Ben & Westminster Palace',
    address: 'Westminster, London SW1A 0AA, United Kingdom',
    coordinates: [-0.1246, 51.5007],
    category: 'attraction',
    country: 'United Kingdom',
    countrycode: 'GB',
    city: 'London',
  },
  {
    id: 'dub-burj-khalifa',
    name: 'Burj Khalifa & Dubai Mall',
    address: '1 Sheikh Mohammed bin Rashid Blvd, Downtown Dubai, United Arab Emirates',
    coordinates: [55.2744, 25.1972],
    category: 'attraction',
    country: 'United Arab Emirates',
    countrycode: 'AE',
    city: 'Dubai',
  },
  {
    id: 'ny-times-sq',
    name: 'Times Square & Broadway',
    address: 'Manhattan, New York, NY 10036, United States',
    coordinates: [-73.9851, 40.758],
    category: 'attraction',
    country: 'United States',
    countrycode: 'US',
    city: 'New York',
  },
  {
    id: 'tok-shibuya',
    name: 'Shibuya Crossing',
    address: 'Shibuya City, Tokyo 150-0043, Japan',
    coordinates: [139.7016, 35.6591],
    category: 'attraction',
    country: 'Japan',
    countrycode: 'JP',
    city: 'Tokyo',
  },
  {
    id: 'sin-marina-bay',
    name: 'Marina Bay Sands',
    address: '10 Bayfront Ave, Singapore 018956',
    coordinates: [103.8607, 1.2838],
    category: 'attraction',
    country: 'Singapore',
    countrycode: 'SG',
    city: 'Singapore',
  },
  {
    id: 'syd-opera-house',
    name: 'Sydney Opera House',
    address: 'Bennelong Point, Sydney NSW 2000, Australia',
    coordinates: [151.2153, -33.8568],
    category: 'attraction',
    country: 'Australia',
    countrycode: 'AU',
    city: 'Sydney',
  },
  {
    id: 'rom-colosseum',
    name: 'Colosseum & Roman Forum',
    address: 'Piazza del Colosseo, 1, 00184 Roma RM, Italy',
    coordinates: [12.4922, 41.8902],
    category: 'attraction',
    country: 'Italy',
    countrycode: 'IT',
    city: 'Rome',
  },
  {
    id: 'sf-ggb',
    name: 'Golden Gate Bridge Vista Point',
    address: 'Golden Gate Bridge, San Francisco, CA, United States',
    coordinates: [-122.4783, 37.8199],
    category: 'attraction',
    country: 'United States',
    countrycode: 'US',
    city: 'San Francisco',
  },
];

// Helper: Common Indian aliases and alternative spellings
const QUERY_ALIASES: Record<string, string[]> = {
  bangalore: ['bengaluru'],
  bengaluru: ['bangalore'],
  bombay: ['mumbai'],
  mumbai: ['bombay'],
  calcutta: ['kolkata'],
  kolkata: ['calcutta'],
  madras: ['chennai'],
  chennai: ['madras'],
  delhi: ['new delhi', 'dilli'],
  cp: ['connaught place'],
  igi: ['indira gandhi international airport', 'delhi airport'],
  taj: ['taj mahal'],
  gateway: ['gateway of india'],
};

export async function searchLocations(
  query: string,
  userCoords?: Coordinates
): Promise<LocationPoint[]> {
  // If query is empty, return smart top destinations
  if (!query || query.trim().length === 0) {
    return POPULAR_LOCATIONS.slice(0, 8);
  }

  const cleanQ = query.trim().toLowerCase();

  // 1. Check in local presets with alias expansion
  const expandedTerms = [cleanQ];
  for (const [key, aliases] of Object.entries(QUERY_ALIASES)) {
    if (cleanQ.includes(key)) {
      expandedTerms.push(...aliases);
    }
  }

  const localMatches = POPULAR_LOCATIONS.filter((loc) => {
    const locName = loc.name.toLowerCase();
    const locAddr = loc.address.toLowerCase();
    const locCity = (loc.city || '').toLowerCase();
    const locState = (loc.state || '').toLowerCase();
    const locCountry = (loc.country || '').toLowerCase();

    return expandedTerms.some(
      (term) =>
        locName.includes(term) ||
        locAddr.includes(term) ||
        locCity.includes(term) ||
        locState.includes(term) ||
        locCountry.includes(term)
    );
  });

  // 2. Fetch worldwide results from upgraded backend (Photon Komoot OSM with Nominatim failover)
  try {
    let url = `/api/geocode?q=${encodeURIComponent(query.trim())}`;
    if (userCoords && !isNaN(userCoords[0]) && !isNaN(userCoords[1])) {
      url += `&lat=${userCoords[1]}&lon=${userCoords[0]}`;
    }

    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const osmResults: LocationPoint[] = data.map((item: any) => ({
          id: `osm-${item.place_id || Math.floor(Math.random() * 1000000)}`,
          name: item.name || (item.display_name ? item.display_name.split(',')[0] : 'Unknown Location'),
          address: item.display_name || '',
          coordinates: [parseFloat(item.lon), parseFloat(item.lat)] as Coordinates,
          category: item.type || 'place',
          country: item.country || (item.address?.country),
          countrycode: item.countrycode || (item.address?.country_code?.toUpperCase()),
          state: item.state || (item.address?.state),
          city: item.city || item.address?.city || item.address?.town || item.address?.suburb,
        }));

        // Deduplicate and combine matches
        const combined = [...localMatches];
        for (const osm of osmResults) {
          if (
            !combined.some(
              (c) =>
                Math.abs(c.coordinates[0] - osm.coordinates[0]) < 0.002 &&
                Math.abs(c.coordinates[1] - osm.coordinates[1]) < 0.002
            )
          ) {
            combined.push(osm);
          }
        }
        return combined.slice(0, 10);
      }
    }
  } catch (err) {
    console.warn('Geocoding remote query error:', err);
  }

  return localMatches.length > 0 ? localMatches : POPULAR_LOCATIONS.slice(0, 6);
}

export async function reverseGeocode(coordinates: Coordinates): Promise<LocationPoint> {
  const [lon, lat] = coordinates;
  try {
    const res = await fetch(`/api/reverse-geocode?lat=${lat}&lon=${lon}`);
    if (res.ok) {
      const item = await res.json();
      return {
        id: `rev-${Date.now()}`,
        name: item.name || item.address?.road || item.address?.neighbourhood || 'Selected Location',
        address: item.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
        coordinates: [lon, lat],
        isCustom: true,
        country: item.country || item.address?.country,
        countrycode: item.countrycode || item.address?.country_code?.toUpperCase(),
        state: item.state || item.address?.state,
        city: item.city || item.address?.city || item.address?.town,
      };
    }
  } catch (e) {
    console.warn('Reverse geocoding error:', e);
  }

  return {
    id: `rev-${Date.now()}`,
    name: `Dropped Pin (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
    address: `Latitude: ${lat.toFixed(5)}, Longitude: ${lon.toFixed(5)}`,
    coordinates: [lon, lat],
    isCustom: true,
  };
}

// Calculate bearing/heading in degrees between two coordinates
export function calculateHeading(from: Coordinates, to: Coordinates): number {
  const [lon1, lat1] = from.map((deg) => (deg * Math.PI) / 180);
  const [lon2, lat2] = to.map((deg) => (deg * Math.PI) / 180);
  const dLon = lon2 - lon1;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

export interface GeoPositionDetails {
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
}

// Check if client is located in India based on timezone or IP
export function isUserInIndia(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const offset = new Date().getTimezoneOffset();
    if (
      tz.includes('Kolkata') ||
      tz.includes('Calcutta') ||
      tz.includes('India') ||
      offset === -330
    ) {
      return true;
    }
  } catch (e) {}
  return false;
}

export async function getCurrentUserPosition(): Promise<Coordinates> {
  // 1. Check if user has a previously calibrated valid location in localStorage
  let cachedCoords: Coordinates | null = null;
  try {
    const raw = localStorage.getItem('aethernav_last_known_location');
    if (raw) {
      cachedCoords = JSON.parse(raw);
    }
  } catch (e) {
    // ignore
  }

  // 2. High-Accuracy Browser GPS request (enableHighAccuracy: true, fresh hardware fix)
  const tryBrowserGeo = (highAcc: boolean, timeoutMs: number): Promise<Coordinates | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: Coordinates = [pos.coords.longitude, pos.coords.latitude];
          try {
            localStorage.setItem('aethernav_last_known_location', JSON.stringify(coords));
          } catch (e) {}
          resolve(coords);
        },
        (err) => {
          console.warn(`Browser geolocation (highAccuracy=${highAcc}) error:`, err.message);
          resolve(null);
        },
        { timeout: timeoutMs, enableHighAccuracy: highAcc, maximumAge: 0 }
      );
    });
  };

  // Try high accuracy first (5s timeout)
  let coords = await tryBrowserGeo(true, 5000);
  if (coords) return coords;

  // Try standard accuracy if high accuracy timed out (e.g. indoors)
  coords = await tryBrowserGeo(false, 3000);
  if (coords) return coords;

  // 3. Fallback to IP-based Geolocation via backend proxy
  try {
    const res = await fetch('/api/ip-location');
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const ipCoords: Coordinates = [data.longitude, data.latitude];
        try {
          localStorage.setItem('aethernav_last_known_location', JSON.stringify(ipCoords));
        } catch (e) {}
        return ipCoords;
      }
    }
  } catch (e) {
    console.warn('Backend IP location error:', e);
  }

  // 4. Fallback to direct client-side IP lookup
  try {
    const directRes = await fetch('https://ipapi.co/json/');
    if (directRes.ok) {
      const data = await directRes.json();
      if (data && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const ipCoords: Coordinates = [data.longitude, data.latitude];
        return ipCoords;
      }
    }
  } catch (e) {
    console.warn('Direct IP location error:', e);
  }

  // 5. Use last cached coords or authentic regional default
  if (cachedCoords) {
    return cachedCoords;
  }

  // If user is in India (by timezone or locale), default to New Delhi [77.2090, 28.6139]
  if (isUserInIndia()) {
    return [77.2090, 28.6139];
  }

  return [77.2090, 28.6139];
}

// Watch user position continuously with enableHighAccuracy: true
export function watchUserPosition(
  onLocationUpdate: (coords: Coordinates, details?: GeoPositionDetails) => void
): () => void {
  if (!navigator.geolocation) {
    return () => {};
  }

  let lastCoords: Coordinates | null = null;

  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const coords: Coordinates = [pos.coords.longitude, pos.coords.latitude];
      try {
        localStorage.setItem('aethernav_last_known_location', JSON.stringify(coords));
      } catch (e) {}

      let heading = pos.coords.heading;
      if (heading === null || isNaN(heading) || heading === undefined) {
        if (lastCoords) {
          const dLng = coords[0] - lastCoords[0];
          const dLat = coords[1] - lastCoords[1];
          if (Math.hypot(dLng, dLat) > 0.00003) {
            heading = calculateHeading(lastCoords, coords);
          }
        }
      }
      lastCoords = coords;

      onLocationUpdate(coords, {
        heading: heading ?? null,
        speed: pos.coords.speed ?? null,
        accuracy: pos.coords.accuracy ?? null,
      });
    },
    (err) => {
      console.warn('watchPosition (enableHighAccuracy: true) error:', err.message);
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
  );

  return () => {
    navigator.geolocation.clearWatch(watchId);
  };
}
