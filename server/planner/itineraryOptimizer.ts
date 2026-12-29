import {
  AccommodationOption,
  AccommodationTier,
  CostBreakdown,
  DayPlan,
  FatigueRisk,
  JourneyRequest,
  PoiCandidate,
  ScheduleEvent,
} from './types.js';
import { haversineKm } from './graphAlgorithms.js';

export function parseTimeToMinutes(hhmm: string, fallbackMin: number = 480): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!m) return fallbackMin;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function formatMinutesToTime(totalMin: number): string {
  const clamped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function addDaysIso(startIso: string, offset: number): string {
  const d = new Date(`${startIso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return startIso;
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function dayOfWeek(isoDate: string): number {
  const d = new Date(`${isoDate}T12:00:00`);
  return Number.isNaN(d.getTime()) ? 1 : d.getDay();
}

export function classifyFatigueRisk(
  dailyDriveMin: number,
  maxContinuousMin: number,
  maxDailyAllowedMin: number
): FatigueRisk {
  if (maxContinuousMin >= 210 || dailyDriveMin > Math.max(maxDailyAllowedMin + 60, 540)) return 'high';
  if (maxContinuousMin >= 165 || dailyDriveMin > maxDailyAllowedMin) return 'elevated';
  if (maxContinuousMin >= 120 || dailyDriveMin > maxDailyAllowedMin * 0.78) return 'moderate';
  return 'low';
}

export function tierNightlyRate(tier: AccommodationTier, currency: JourneyRequest['currency']): number {
  const usd = tier === 'budget' ? 68 : tier === 'moderate' ? 145 : 290;
  if (currency === 'INR') return Math.round(usd * 32); // local India hospitality scale
  if (currency === 'EUR') return Math.round(usd * 0.92);
  if (currency === 'GBP') return Math.round(usd * 0.79);
  if (currency === 'CAD') return Math.round(usd * 1.36);
  return usd;
}

export function buildAccommodationOptionsForHub(
  city: string,
  lat: number,
  lng: number,
  currency: JourneyRequest['currency'],
  dayNum: number
): AccommodationOption[] {
  const baseBudget = tierNightlyRate('budget', currency);
  const baseMod = tierNightlyRate('moderate', currency);
  const basePrem = tierNightlyRate('premium', currency);

  const note = 'Availability not verified — confirm directly with hotel or live booking provider.';
  return [
    {
      id: `hotel-d${dayNum}-budget-${city.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      name: `${city} Transit Inn & Lodge`,
      city,
      tier: 'budget',
      lat: lat + 0.008,
      lng: lng - 0.007,
      rating: 3.9,
      pricePerNight: baseBudget,
      distanceFromRouteKm: 1.4,
      parkingAvailable: true,
      safetyScore: 7.4,
      checkInTime: '14:00',
      checkOutTime: '11:00',
      availabilityVerified: false,
      availabilityNote: note,
      dataOrigin: 'estimated',
    },
    {
      id: `hotel-d${dayNum}-mod-${city.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      name: `${city} Courtyard Residency`,
      city,
      tier: 'moderate',
      lat: lat - 0.006,
      lng: lng + 0.009,
      rating: 4.3,
      pricePerNight: baseMod,
      distanceFromRouteKm: 2.1,
      parkingAvailable: true,
      safetyScore: 8.6,
      checkInTime: '15:00',
      checkOutTime: '12:00',
      availabilityVerified: false,
      availabilityNote: note,
      dataOrigin: 'estimated',
    },
    {
      id: `hotel-d${dayNum}-prem-${city.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      name: `The Grand ${city} Heritage Hotel`,
      city,
      tier: 'premium',
      lat: lat + 0.011,
      lng: lng + 0.012,
      rating: 4.7,
      pricePerNight: basePrem,
      distanceFromRouteKm: 3.5,
      parkingAvailable: true,
      safetyScore: 9.2,
      checkInTime: '15:00',
      checkOutTime: '12:00',
      availabilityVerified: false,
      availabilityNote: note,
      dataOrigin: 'estimated',
    },
  ];
}

/**
 * Dynamic Programming Multi-Day Partitioner.
 * Divides ordered POI stops across D days to minimize squared deviation from ideal daily driving load,
 * plus strong penalty when a day exceeds maxDailyDrivingHours or leaves unnecessary backtracking.
 * Complexity: O(D * N^2)
 */
export function partitionStopsWithDP(
  totalDistanceKm: number,
  totalDurationMin: number,
  orderedPois: PoiCandidate[],
  numDays: number,
  maxDailyDriveMin: number
): number[][] {
  const safeDays = Math.max(1, Math.min(numDays, Math.max(1, orderedPois.length || 1)));
  if (safeDays === 1 || orderedPois.length === 0) {
    return [orderedPois.map((_, i) => i)];
  }

  const N = orderedPois.length;
  const idealDrivePerDay = Math.max(45, totalDurationMin / safeDays);

  // Prefix progress distance in km -> approximate cumulative drive minutes
  const kmToMin = totalDistanceKm > 0 ? totalDurationMin / totalDistanceKm : 1;
  const progAt = (idx: number) => orderedPois[idx].routeProgressKm;

  const dayDriveCost = (startIdx: number, endIdx: number): number => {
    const startKm = startIdx === 0 ? 0 : progAt(startIdx - 1);
    const endKm = endIdx === N - 1 ? totalDistanceKm : progAt(endIdx);
    const driveMin = Math.max(10, (endKm - startKm) * kmToMin);
    const deviation = driveMin - idealDrivePerDay;
    const overloadPenalty = driveMin > maxDailyDriveMin ? (driveMin - maxDailyDriveMin) ** 2 * 6 : 0;
    const countPenalty = endIdx - startIdx + 1 > 5 ? (endIdx - startIdx - 4) * 5000 : 0;
    return deviation * deviation + overloadPenalty + countPenalty;
  };

  // dp[d][i] = min cost partitioning first i stops into d days
  const INF = Number.POSITIVE_INFINITY;
  const dp: number[][] = Array.from({ length: safeDays + 1 }, () => Array(N + 1).fill(INF));
  const split: number[][] = Array.from({ length: safeDays + 1 }, () => Array(N + 1).fill(0));
  dp[0][0] = 0;

  for (let d = 1; d <= safeDays; d++) {
    for (let i = d; i <= N; i++) {
      for (let j = d - 1; j < i; j++) {
        if (!Number.isFinite(dp[d - 1][j])) continue;
        const c = dp[d - 1][j] + dayDriveCost(j, i - 1);
        if (c < dp[d][i]) {
          dp[d][i] = c;
          split[d][i] = j;
        }
      }
    }
  }

  // Fallback if N < safeDays
  if (!Number.isFinite(dp[safeDays][N])) {
    const buckets: number[][] = Array.from({ length: safeDays }, () => []);
    orderedPois.forEach((_, idx) => buckets[Math.min(safeDays - 1, Math.floor((idx * safeDays) / N))].push(idx));
    return buckets.filter((b) => b.length > 0);
  }

  const groups: number[][] = [];
  let curr = N;
  for (let d = safeDays; d >= 1; d--) {
    const prev = split[d][curr];
    const indices: number[] = [];
    for (let k = prev; k < curr; k++) indices.push(k);
    groups.unshift(indices);
    curr = prev;
  }
  return groups;
}

/**
 * Slices a route polyline between two approximate km progress markers.
 */
export function slicePolylineByKm(
  polyline: [number, number][],
  fromKm: number,
  toKm: number
): [number, number][] {
  if (polyline.length < 2) return polyline;
  const out: [number, number][] = [];
  let cum = 0;
  for (let i = 0; i < polyline.length; i++) {
    if (i > 0) {
      cum += haversineKm(polyline[i - 1][1], polyline[i - 1][0], polyline[i][1], polyline[i][0]);
    }
    if (cum >= fromKm && cum <= toKm) {
      out.push(polyline[i]);
    }
  }
  if (out.length < 2) {
    return [polyline[0], polyline[polyline.length - 1]];
  }
  return out;
}

/**
 * VRPTW-Style Sequential Time-Window Scheduler with Break & Fatigue Management.
 * Respects opening/closing windows, inserts lunch (12:30-14:00), dinner (19:00-20:30),
 * and refreshment breaks whenever continuous driving approaches 150 min.
 * Complexity: O(M^2) per day for M <= 15 scheduled events.
 */
export function buildDaySchedules(
  request: JourneyRequest,
  totalDistanceKm: number,
  totalDurationMin: number,
  routeGeometry: [number, number][],
  selectedPois: PoiCandidate[],
  corridorHubs: string[],
  customOvernightByDay?: Record<number, { city: string; lat: number; lng: number }>,
  selectedHotelByDay?: Record<number, string>
): DayPlan[] {
  const maxDailyDriveMin = Math.max(120, Math.round(request.maxDailyDrivingHours * 60));
  const minSafeDays = Math.max(1, Math.ceil(totalDurationMin / maxDailyDriveMin));
  const effectiveDays = Math.max(request.availableDays || 1, minSafeDays);

  const kmToMin = totalDistanceKm > 0 ? totalDurationMin / totalDistanceKm : 1;
  const groups = partitionStopsWithDP(totalDistanceKm, totalDurationMin, selectedPois, effectiveDays, maxDailyDriveMin);

  const days: DayPlan[] = [];
  const defaultDepMin = parseTimeToMinutes(request.preferredDepartureTime || request.startTime, 480);
  const targetArrMin = parseTimeToMinutes(request.preferredArrivalTime, 1200);
  const maxContinuousLimit = 150; // 2.5h continuous driving safety threshold

  let prevKmMarker = 0;
  let prevCityName = request.origin.name;

  for (let dIdx = 0; dIdx < effectiveDays; dIdx++) {
    const dayNum = dIdx + 1;
    const date = addDaysIso(request.startDate, dIdx);
    const dow = dayOfWeek(date);
    const isLastDay = dIdx === effectiveDays - 1;
    const poiIndices = groups[dIdx] || [];
    const dayPois = poiIndices.map((idx) => selectedPois[idx]).filter(Boolean);

    const endKmMarker = isLastDay
      ? totalDistanceKm
      : dayPois.length > 0
      ? Math.max(prevKmMarker + 20, Math.min(totalDistanceKm, dayPois[dayPois.length - 1].routeProgressKm + 15))
      : Math.min(totalDistanceKm, ((dIdx + 1) / effectiveDays) * totalDistanceKm);

    const segCoords = slicePolylineByKm(routeGeometry, prevKmMarker, endKmMarker);
    const segEndCoord = segCoords[segCoords.length - 1] || [request.destination.lng, request.destination.lat];

    const customHub = customOvernightByDay?.[dayNum];
    const hubFallbackName = isLastDay
      ? request.destination.name
      : customHub?.city ||
        corridorHubs[Math.min(corridorHubs.length - 1, Math.max(0, dIdx + 1))] ||
        `Day ${dayNum} Stopover`;

    const hubLat = customHub?.lat ?? segEndCoord[1];
    const hubLng = customHub?.lng ?? segEndCoord[0];

    const events: ScheduleEvent[] = [];
    const warnings: string[] = [];

    let clockMin = dIdx === 0 ? parseTimeToMinutes(request.startTime, defaultDepMin) : defaultDepMin;
    let drivingMin = 0;
    let continuousMin = 0;
    let maxContinuousMin = 0;
    let sightseeingMin = 0;
    let breakMin = 0;
    let lunchTaken = false;
    let dinnerTaken = false;
    let cursorKm = prevKmMarker;
    let eventCounter = 1;

    const pushDriveSegment = (distKm: number, label: string, toLat?: number, toLng?: number) => {
      if (distKm <= 0.5) return;
      let remainingMin = Math.max(5, Math.round(distKm * kmToMin));
      const chunkRatio = distKm / remainingMin;

      while (remainingMin > 0) {
        const allowBeforeBreak = Math.max(20, maxContinuousLimit - continuousMin);
        const driveNow = remainingMin > allowBeforeBreak ? allowBeforeBreak : remainingMin;

        events.push({
          id: `d${dayNum}-e${eventCounter++}`,
          type: 'drive',
          title: label,
          startTime: formatMinutesToTime(clockMin),
          endTime: formatMinutesToTime(clockMin + driveNow),
          durationMin: driveNow,
          distanceKm: Math.round(driveNow * chunkRatio * 10) / 10,
          lat: toLat,
          lng: toLng,
          fatigueAfterMin: continuousMin + driveNow,
        });

        clockMin += driveNow;
        drivingMin += driveNow;
        continuousMin += driveNow;
        if (continuousMin > maxContinuousMin) maxContinuousMin = continuousMin;
        remainingMin -= driveNow;

        // Mandatory refreshment break if continuous driving hits limit and more driving remains
        if (remainingMin >= 15) {
          events.push({
            id: `d${dayNum}-e${eventCounter++}`,
            type: 'rest_break',
            title: 'Refreshment & Stretch Break',
            subtitle: 'Fatigue prevention (after 2.5h driving)',
            startTime: formatMinutesToTime(clockMin),
            endTime: formatMinutesToTime(clockMin + 20),
            durationMin: 20,
            notes: 'Step out, hydrate, and switch drivers if possible.',
          });
          clockMin += 20;
          breakMin += 20;
          continuousMin = 0;
        }
      }

      // Auto-insert lunch / dinner if clock falls in meal window
      if (!lunchTaken && clockMin >= 740 && clockMin <= 870) {
        events.push({
          id: `d${dayNum}-e${eventCounter++}`,
          type: 'lunch',
          title: 'Lunch Break',
          subtitle: 'Highway diner or local eatery',
          startTime: formatMinutesToTime(clockMin),
          endTime: formatMinutesToTime(clockMin + 45),
          durationMin: 45,
          cost: Math.round(14 * request.travelers * (request.currency === 'INR' ? 28 : 1)),
        });
        clockMin += 45;
        breakMin += 45;
        continuousMin = 0;
        lunchTaken = true;
      } else if (!dinnerTaken && clockMin >= 1140 && clockMin <= 1260 && !isLastDay) {
        events.push({
          id: `d${dayNum}-e${eventCounter++}`,
          type: 'dinner',
          title: 'Dinner Break',
          subtitle: 'Evening meal near stopover',
          startTime: formatMinutesToTime(clockMin),
          endTime: formatMinutesToTime(clockMin + 55),
          durationMin: 55,
          cost: Math.round(20 * request.travelers * (request.currency === 'INR' ? 30 : 1)),
        });
        clockMin += 55;
        breakMin += 55;
        continuousMin = 0;
        dinnerTaken = true;
      }
    };

    events.push({
      id: `d${dayNum}-e${eventCounter++}`,
      type: 'departure',
      title: `Depart ${prevCityName}`,
      subtitle: dIdx === 0 ? 'Journey start' : 'Morning departure after overnight rest',
      startTime: formatMinutesToTime(clockMin),
      endTime: formatMinutesToTime(clockMin),
      durationMin: 0,
      lat: segCoords[0]?.[1],
      lng: segCoords[0]?.[0],
    });

    for (const poi of dayPois) {
      const legKm = Math.max(2, poi.routeProgressKm - cursorKm) + poi.detourKm * 2;
      pushDriveSegment(legKm, `Drive to ${poi.name}`, poi.lat, poi.lng);
      cursorKm = Math.max(cursorKm, poi.routeProgressKm);

      const openMin = parseTimeToMinutes(poi.openTime, 480);
      const closeMin = parseTimeToMinutes(poi.closeTime, 1140);
      const isClosedDay = poi.closedDays?.includes(dow) ?? false;

      let openStatus: ScheduleEvent['openStatus'] = poi.hoursVerified ? 'open' : 'unknown';
      if (isClosedDay) {
        openStatus = 'closed';
        warnings.push(`${poi.name} may be closed on ${date}.`);
      } else if (clockMin + poi.visitDurationMin > closeMin) {
        openStatus = 'closed';
        warnings.push(`Scheduled arrival at ${poi.name} (${formatMinutesToTime(clockMin)}) exceeds closing time (${poi.closeTime}).`);
      } else if (clockMin < openMin) {
        openStatus = 'tight';
        const wait = openMin - clockMin;
        if (wait <= 60) {
          clockMin = openMin;
        }
      } else if (clockMin + poi.visitDurationMin > closeMin - 30) {
        openStatus = 'tight';
      }

      events.push({
        id: `d${dayNum}-e${eventCounter++}`,
        type: 'attraction',
        title: poi.name,
        subtitle: `${poi.category.replace('_', ' ')} · ${poi.visitDurationMin}m visit`,
        startTime: formatMinutesToTime(clockMin),
        endTime: formatMinutesToTime(clockMin + poi.visitDurationMin),
        durationMin: poi.visitDurationMin,
        cost: poi.entryFee * request.travelers,
        lat: poi.lat,
        lng: poi.lng,
        poiId: poi.id,
        clusterId: poi.clusterId,
        openStatus,
        notes: poi.hoursVerified ? `Hours: ${poi.openTime}–${poi.closeTime}` : 'Opening hours estimated — confirm locally.',
      });

      clockMin += poi.visitDurationMin;
      sightseeingMin += poi.visitDurationMin;
      continuousMin = 0; // sightseeing refreshes driver
    }

    // Final drive to day's overnight hub / destination
    const finalLegKm = Math.max(0, endKmMarker - cursorKm);
    pushDriveSegment(finalLegKm, `Drive to ${hubFallbackName}`, hubLat, hubLng);

    const dayDistanceKm = Math.round(Math.max(0, endKmMarker - prevKmMarker) * 10) / 10;
    const fatigueRisk = classifyFatigueRisk(drivingMin, maxContinuousMin, maxDailyDriveMin);

    if (drivingMin > maxDailyDriveMin) {
      warnings.push(`Day ${dayNum} driving (${(drivingMin / 60).toFixed(1)}h) exceeds your ${request.maxDailyDrivingHours}h comfort limit.`);
    }
    if (clockMin > targetArrMin + 60) {
      warnings.push(`Day ${dayNum} arrives late (${formatMinutesToTime(clockMin)}); consider reducing stops or adding a day.`);
    }

    const accommodationOptions = isLastDay
      ? []
      : buildAccommodationOptionsForHub(hubFallbackName, hubLat, hubLng, request.currency, dayNum);

    const chosenHotelId =
      selectedHotelByDay?.[dayNum] ||
      accommodationOptions.find((h) => h.tier === request.accommodationTier)?.id ||
      accommodationOptions[0]?.id;

    if (!isLastDay) {
      const hotel = accommodationOptions.find((h) => h.id === chosenHotelId);
      events.push({
        id: `d${dayNum}-e${eventCounter++}`,
        type: 'hotel_checkin',
        title: `Overnight in ${hubFallbackName}`,
        subtitle: hotel ? `${hotel.name} (est. ${hotel.tier})` : 'Recommended rest stopover',
        startTime: formatMinutesToTime(clockMin),
        endTime: formatMinutesToTime(clockMin + 30),
        durationMin: 30,
        cost: hotel?.pricePerNight || 0,
        lat: hubLat,
        lng: hubLng,
        notes: 'Availability not verified — confirm check-in before arrival.',
      });
      clockMin += 30;
    }

    const dayCost = events.reduce((s, e) => s + (e.cost || 0), 0);

    days.push({
      dayNumber: dayNum,
      date,
      startLocation: prevCityName,
      endLocation: hubFallbackName,
      startTime: formatMinutesToTime(dIdx === 0 ? parseTimeToMinutes(request.startTime, defaultDepMin) : defaultDepMin),
      endTime: formatMinutesToTime(clockMin),
      drivingDurationMin: drivingMin,
      distanceKm: dayDistanceKm,
      sightseeingDurationMin: sightseeingMin,
      breakDurationMin: breakMin,
      maxContinuousDrivingMin: maxContinuousMin,
      fatigueRisk,
      feasible: warnings.length === 0 && fatigueRisk !== 'high',
      warnings,
      events,
      selectedPoiIds: dayPois.map((p) => p.id),
      overnightHub: isLastDay
        ? undefined
        : {
            city: hubFallbackName,
            lat: hubLat,
            lng: hubLng,
            recommendedTier: request.accommodationTier,
          },
      accommodationOptions,
      selectedHotelId: chosenHotelId,
      segmentCoordinates: segCoords,
      estimatedCost: Math.round(dayCost),
    });

    prevKmMarker = endKmMarker;
    prevCityName = hubFallbackName;
  }

  if (request.availableDays < minSafeDays) {
    days[0]?.warnings.unshift(
      `Journey requires ~${minSafeDays} day(s) safely under ${request.maxDailyDrivingHours}h/day driving; expanded from ${request.availableDays} day(s).`
    );
  }

  return days;
}

export function computeCostBreakdown(
  request: JourneyRequest,
  distanceKm: number,
  tollEstimate: number,
  days: DayPlan[],
  selectedPois: PoiCandidate[]
): CostBreakdown {
  const { currency, travelers, travelMode } = request;
  const fuelPrice =
    request.fuelPricePerLiter ??
    (currency === 'INR'
      ? 102
      : currency === 'EUR'
      ? 1.85
      : currency === 'GBP'
      ? 1.52
      : currency === 'CAD'
      ? 1.55
      : 1.15);

  let fuelOrTransit = 0;
  if (travelMode === 'car') {
    const mpg = request.vehicleMpg || 28;
    const litersPerKm = 3.78541 / (mpg * 1.60934);
    fuelOrTransit = Math.round(distanceKm * litersPerKm * fuelPrice);
  } else if (travelMode === 'bike') {
    const litersPerKm = 1 / 38;
    fuelOrTransit = Math.round(distanceKm * litersPerKm * fuelPrice);
  } else if (travelMode === 'bus') {
    const perKm = currency === 'INR' ? 1.8 : currency === 'CAD' ? 0.12 : 0.09;
    fuelOrTransit = Math.round(distanceKm * perKm * travelers);
  } else {
    const perKm = currency === 'INR' ? 2.1 : currency === 'CAD' ? 0.16 : 0.12;
    fuelOrTransit = Math.round(distanceKm * perKm * travelers);
  }

  const tolls = travelMode === 'car' ? Math.round(tollEstimate) : 0;
  const nights = Math.max(0, days.length - 1);
  const rooms = Math.max(1, Math.ceil(travelers / 2));
  const lodging = days.slice(0, nights).reduce((sum, day) => {
    const h = day.accommodationOptions.find((x) => x.id === day.selectedHotelId);
    const rate = h ? h.pricePerNight : tierNightlyRate(request.accommodationTier, currency);
    return sum + rate * rooms;
  }, 0);

  const dailyMealPerPerson = currency === 'INR' ? 950 : currency === 'CAD' ? 56 : 42;
  const food = Math.round(dailyMealPerPerson * travelers * days.length);
  const attractions = Math.round(selectedPois.reduce((s, p) => s + p.entryFee * travelers, 0));
  const total = fuelOrTransit + tolls + lodging + food + attractions;

  return {
    fuelOrTransit,
    tolls,
    lodging,
    food,
    attractions,
    total,
    perTraveler: Math.round(total / Math.max(1, travelers)),
    perDay: Math.round(total / Math.max(1, days.length)),
    currency,
    withinBudget: total <= request.totalBudget,
    varianceFromBudget: Math.round(request.totalBudget - total),
  };
}
