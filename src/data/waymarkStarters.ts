import { WaymarkTrip, WaymarkPreferences } from '../types/waymark';

export const DAY_PALETTE = [
  '#0d9488', // Teal
  '#d97706', // Amber
  '#4f46e5', // Indigo
  '#e11d48', // Rose
  '#059669', // Emerald
  '#7c3aed', // Violet
  '#0284c7', // Sky
  '#ea580c', // Orange
];

function getUpcomingStartDate(daysAhead = 7): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export const DEFAULT_WAYMARK_PREFERENCES: WaymarkPreferences = {
  distanceUnit: 'mi',
  tempUnit: 'F',
  avoidTolls: false,
  avoidHighways: false,
  mapStyle: 'streets',
};

export function createStarterTrips(): WaymarkTrip[] {
  const pchStart = getUpcomingStartDate(5);
  const brpStart = getUpcomingStartDate(12);

  return [
    {
      id: 'starter-pch',
      name: 'Pacific Coast Highway',
      subtitle: 'San Francisco to Santa Barbara along California Route 1',
      startDate: pchStart,
      budget: 1450,
      currency: 'USD',
      mpg: 28,
      fuelPrice: 4.85,
      updatedAt: new Date().toISOString(),
      legExpenses: {},
      days: [
        {
          id: 'pch-day-1',
          dayNumber: 1,
          title: 'Golden Gate to Monterey Bay',
          color: DAY_PALETTE[0],
          stops: [
            {
              id: 'pch-s1',
              name: 'Golden Gate Overlook',
              location: 'San Francisco, CA',
              coordinates: [-122.4730, 37.8077],
              durationMinutes: 45,
              notes: 'Best early morning before marine fog rolls in. Free parking near Langdon Court; pack a windbreaker.',
              expenses: { fuel: 0, lodging: 0, food: 18, activities: 0 },
            },
            {
              id: 'pch-s2',
              name: 'Half Moon Bay State Beach',
              location: 'Half Moon Bay, CA',
              coordinates: [-122.4445, 37.4636],
              durationMinutes: 60,
              notes: 'Grab sourdough coffee nearby and walk the Coastal Trail blufftop. State park day-use fee applies.',
              expenses: { fuel: 0, lodging: 0, food: 34, activities: 10 },
            },
            {
              id: 'pch-s3',
              name: 'Monterey & Cannery Row',
              location: 'Monterey, CA',
              coordinates: [-121.9018, 36.6180],
              durationMinutes: 120,
              notes: 'Sunset along the Monterey Bay Coastal Trail. Great overnight base before Big Sur cliffs tomorrow.',
              expenses: { fuel: 0, lodging: 245, food: 78, activities: 65 },
            },
          ],
        },
        {
          id: 'pch-day-2',
          dayNumber: 2,
          title: 'Big Sur Cliffs & Waterfalls',
          color: DAY_PALETTE[1],
          stops: [
            {
              id: 'pch-s4',
              name: 'Bixby Creek Bridge',
              location: 'Big Sur, CA',
              coordinates: [-121.9017, 36.3715],
              durationMinutes: 35,
              notes: 'Park on the north-side dirt turnout for the iconic arch angle. Watch oncoming highway traffic when crossing.',
              expenses: { fuel: 0, lodging: 0, food: 0, activities: 0 },
            },
            {
              id: 'pch-s5',
              name: 'McWay Falls Overlook',
              location: 'Julia Pfeiffer Burns SP, CA',
              coordinates: [-121.6722, 36.1578],
              durationMinutes: 50,
              notes: 'Short overlook trail to the 80-ft tidefall. Midday sun illuminates the turquoise cove water.',
              expenses: { fuel: 0, lodging: 0, food: 26, activities: 10 },
            },
            {
              id: 'pch-s6',
              name: 'Moonstone Beach, Cambria',
              location: 'Cambria, CA',
              coordinates: [-121.1169, 35.5761],
              durationMinutes: 90,
              notes: 'Top off gas before leaving Monterey if possible—Big Sur stations run pricier. Walk the cedar boardwalk at dusk.',
              expenses: { fuel: 0, lodging: 215, food: 68, activities: 0 },
            },
          ],
        },
        {
          id: 'pch-day-3',
          dayNumber: 3,
          title: 'Central Coast to Santa Barbara',
          color: DAY_PALETTE[2],
          stops: [
            {
              id: 'pch-s7',
              name: 'Morro Rock',
              location: 'Morro Bay, CA',
              coordinates: [-120.8676, 35.3695],
              durationMinutes: 45,
              notes: 'Watch sea otters near the harbor jetty. Calm flat water makes crisp morning reflections.',
              expenses: { fuel: 0, lodging: 0, food: 24, activities: 0 },
            },
            {
              id: 'pch-s8',
              name: 'Solvang Danish Village',
              location: 'Solvang, CA',
              coordinates: [-120.1376, 34.5958],
              durationMinutes: 75,
              notes: 'Quick inland detour for aebleskiver pastries and bakery stops before dropping back to the coast.',
              expenses: { fuel: 0, lodging: 0, food: 42, activities: 0 },
            },
            {
              id: 'pch-s9',
              name: 'Stearns Wharf',
              location: 'Santa Barbara, CA',
              coordinates: [-119.6852, 34.4106],
              durationMinutes: 90,
              notes: 'Golden hour pier stroll looking back at the Santa Ynez Mountains. First 90 minutes wharf parking is free.',
              expenses: { fuel: 0, lodging: 230, food: 82, activities: 20 },
            },
          ],
        },
      ],
    },
    {
      id: 'starter-brp',
      name: 'Shenandoah & Blue Ridge',
      subtitle: 'Skyline Drive crests and Blue Ridge Parkway overlooks',
      startDate: brpStart,
      budget: 980,
      currency: 'USD',
      mpg: 26,
      fuelPrice: 3.45,
      updatedAt: new Date().toISOString(),
      legExpenses: {},
      days: [
        {
          id: 'brp-day-1',
          dayNumber: 1,
          title: 'Skyline Drive North',
          color: DAY_PALETTE[4],
          stops: [
            {
              id: 'brp-s1',
              name: 'Front Royal Entrance',
              location: 'Front Royal, VA',
              coordinates: [-78.1944, 38.9182],
              durationMinutes: 30,
              notes: 'Download offline park maps before entering. 35 mph speed limit enforced across Skyline Drive.',
              expenses: { fuel: 0, lodging: 0, food: 16, activities: 30 },
            },
            {
              id: 'brp-s2',
              name: 'Marys Rock Tunnel & Overlook',
              location: 'Thornton Gap, VA',
              coordinates: [-78.3204, 38.6606],
              durationMinutes: 40,
              notes: 'Pull into the north tunnel lot for layered Shenandoah Valley ridges; expect brisk ridge winds.',
              expenses: { fuel: 0, lodging: 0, food: 0, activities: 0 },
            },
            {
              id: 'brp-s3',
              name: 'Big Meadows Wayside',
              location: 'Luray, VA',
              coordinates: [-78.4363, 38.5236],
              durationMinutes: 110,
              notes: 'Prime wildlife spotting at dusk—watch closely for deer along the roadway. Cozy mountain lodge option.',
              expenses: { fuel: 0, lodging: 195, food: 56, activities: 0 },
            },
          ],
        },
        {
          id: 'brp-day-2',
          dayNumber: 2,
          title: 'Rockfish Gap & Humpback Rocks',
          color: DAY_PALETTE[1],
          stops: [
            {
              id: 'brp-s4',
              name: 'Charlottesville Downtown',
              location: 'Charlottesville, VA',
              coordinates: [-78.4767, 38.0293],
              durationMinutes: 90,
              notes: 'Lunch break off the ridge on the brick pedestrian mall; easy refueling and grocery restock.',
              expenses: { fuel: 0, lodging: 0, food: 48, activities: 15 },
            },
            {
              id: 'brp-s5',
              name: 'Humpback Rocks Overlook',
              location: 'Lyndhurst, VA',
              coordinates: [-78.8986, 37.9619],
              durationMinutes: 90,
              notes: 'Steep 0.8-mile hike rewards with 360° Piedmont and valley views. Sturdy trail shoes recommended.',
              expenses: { fuel: 0, lodging: 165, food: 42, activities: 0 },
            },
          ],
        },
        {
          id: 'brp-day-3',
          dayNumber: 3,
          title: 'Peaks of Otter to Roanoke',
          color: DAY_PALETTE[2],
          stops: [
            {
              id: 'brp-s6',
              name: 'Peaks of Otter Lake',
              location: 'Bedford, VA',
              coordinates: [-79.6024, 37.4451],
              durationMinutes: 75,
              notes: 'Flat 1-mile Abbott Lake loop mirrors Sharp Top Mountain beautifully in calm morning air.',
              expenses: { fuel: 0, lodging: 0, food: 28, activities: 0 },
            },
            {
              id: 'brp-s7',
              name: 'Mill Mountain Star Overlook',
              location: 'Roanoke, VA',
              coordinates: [-79.9394, 37.2481],
              durationMinutes: 60,
              notes: 'Finish the drive with panoramic twilight views over the Roanoke Valley beneath the illuminated star.',
              expenses: { fuel: 0, lodging: 155, food: 64, activities: 0 },
            },
          ],
        },
      ],
    },
  ];
}

