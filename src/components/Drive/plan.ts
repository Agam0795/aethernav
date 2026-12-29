import type { Coordinates as Point } from '../../types/navigation';

export type Place = { name: string; coordinates: Point; region?: string };
export type Road = {
  path: Point[];
  // Cumulative driving minutes at each path vertex and intermediate waypoint.
  times: number[];
  viaTimes: number[];
  minutes: number;
  km: number;
  via: string;
};
export type Visit = Place & { minutes: number; at: number };
export type Day = {
  start: number;
  end: number;
  driving: number;
  until: Point;
  visits: (Visit & { arrival: number })[];
};

export function minutes(value: string) {
  const [hours, mins] = value.split(':').map(Number);
  return hours * 60 + mins;
}

export function duration(value: number) {
  const h = Math.floor(value / 60);
  const m = value % 60;
  return [h && h + 'h', m && m + 'm'].filter(Boolean).join(' ') || '0m';
}

export function clock(min: number) {
  const h = Math.floor(min / 60) % 24;
  return (h % 12 || 12) + ':' + String(min % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
}

export function pointAt(road: Road, minute: number): Point {
  const i = road.times.findIndex(t => t >= minute);
  if (i < 0) return road.path.at(-1)!;
  if (i === 0) return road.path[0];
  const a = road.path[i-1], b = road.path[i];
  const ratio = (minute - road.times[i-1]) / (road.times[i] - road.times[i-1]);
  return [a[0] + (b[0]-a[0])*ratio, a[1] + (b[1]-a[1])*ratio];
}

export function schedule(road: Road, start: number, stop: number, visits: Visit[] = []) {
  if (!(start >= 0 && stop > start && stop < 1440) || visits.some(v => v.minutes > stop-start))
    throw new Error('Choose a driving window long enough for each visit.');
  const days: Day[] = [];
  let driven = 0;
  let time = start;
  let today: Day['visits'] = [];
  let dayStart = 0;
  const finish = () => {
    days.push({ start, end: time, until: pointAt(road, driven), driving: driven - dayStart, visits: today });
    dayStart = driven;
    time = start;
    today = [];
  };
  function driveTo(target: number) {
    while (target - driven > stop - time) {
      driven += stop - time;
      time = stop;
      finish();
    }
    time += target - driven;
    driven = target;
  }
  for (const visit of visits) {
    driveTo(visit.at);
    if (time + visit.minutes > stop) finish();
    today.push({ ...visit, arrival: time });
    time += visit.minutes;
  }
  driveTo(road.minutes);
  finish();
  const nonstop = road.minutes + visits.reduce((sum, v) => sum + v.minutes, 0);
  const elapsed = (days.length - 1) * 1440 + days.at(-1)!.end - start;
  return { days, nonstop, elapsed };
}

export function distance(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin((a[1]-b[1])*rad/2)**2 +
    Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((a[0]-b[0])*rad/2)**2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function closest(road: Road, place: Place) {
  let away = Infinity, at = 0;
  road.path.forEach((p, i) => {
    const d = distance(p, place.coordinates);
    if (d < away) { away = d; at = Math.round(road.times[i]); }
  });
  return { ...place, away, at };
}

export const cities: Place[] = [
  ['Mumbai',72.8777,19.076,'Maharashtra'], ['Bengaluru',77.5946,12.9716,'Karnataka'],
  ['New Delhi',77.209,28.6139,'Delhi'], ['Jaipur',75.7873,26.9124,'Rajasthan'],
  ['Hyderabad',78.4867,17.385,'Telangana'], ['Chennai',80.2707,13.0827,'Tamil Nadu'],
  ['Pune',73.8567,18.5204,'Maharashtra'], ['Ahmedabad',72.5714,23.0225,'Gujarat'],
  ['Agra',78.0081,27.1767,'Uttar Pradesh'], ['Panaji',73.8278,15.4909,'Goa'],
  ['Kolkata',88.3639,22.5726,'West Bengal'], ['Udaipur',73.7125,24.5854,'Rajasthan'],
  ['Vijayapura',75.7100,16.8302,'Karnataka'], ['Hubballi',75.124,15.3647,'Karnataka'],
  ['Solapur',75.907,17.66,'Maharashtra'], ['Nashik',73.7898,19.9975,'Maharashtra'],
  ['Surat',72.8311,21.1702,'Gujarat'], ['Indore',75.8577,22.7196,'Madhya Pradesh'],
  ['Nagpur',79.0882,21.1458,'Maharashtra'], ['Kota',75.8648,25.2138,'Rajasthan'],
  ['Mysuru',76.6394,12.2958,'Karnataka'], ['Kochi',76.2673,9.9312,'Kerala'],
  ['Chandigarh',76.7794,30.7333,'Chandigarh'], ['Lucknow',80.9462,26.8467,'Uttar Pradesh'],
  ['Vadodara',73.1812,22.3072,'Gujarat'], ['Bhopal',77.4126,23.2599,'Madhya Pradesh'],
].map(([name, x, y, region]) => ({ name: String(name), region: region + ', India', coordinates: [+x, +y] }));
