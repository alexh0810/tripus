import type { DayFilter, LatLng, Place, Trip } from './types';

const DAY_MS = 86_400_000;

const isoToDay = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

const tsToLocalDay = (ts: number) => {
  const d = new Date(ts);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
};

export const tripDayCount = (trip: Trip) =>
  Math.max(1, Math.round((isoToDay(trip.endDate) - isoToDay(trip.startDate)) / DAY_MS) + 1);

// Clamped to the trip: a stop before the first day counts as Day 1, after the last as the last day.
export const dayNumber = (trip: Trip, ts: number) =>
  Math.min(tripDayCount(trip), Math.max(1, Math.round((tsToLocalDay(ts) - isoToDay(trip.startDate)) / DAY_MS) + 1));

export const currentDay = (trip: Trip, now = Date.now()) => dayNumber(trip, now);

export const reachedInOrder = (places: Place[]) =>
  places.filter((p) => p.reachedAt != null).sort((a, b) => a.reachedAt! - b.reachedAt!);

export const tokenPosition = (trip: Trip): LatLng => {
  const reached = reachedInOrder(trip.places);
  const last = reached[reached.length - 1] ?? trip.home;
  return { lat: last.lat, lng: last.lng };
};

export const trailPoints = (trip: Trip): LatLng[] =>
  [trip.home, ...reachedInOrder(trip.places)].map(({ lat, lng }) => ({ lat, lng }));

const UNSET = Number.MAX_SAFE_INTEGER;
export const byPlan = (a: Place, b: Place) => (a.order ?? UNSET) - (b.order ?? UNSET) || a.createdAt - b.createdAt;

export const sortPlaces = (places: Place[]) => [
  ...places.filter((p) => p.reachedAt == null).sort(byPlan),
  ...places.filter((p) => p.reachedAt != null).sort((a, b) => b.reachedAt! - a.reachedAt!),
];

export const mapsUrl = (place: Pick<Place, 'name' | 'address'>) =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${place.name}, ${place.address}`);

export const plannedDayOf = (trip: Trip, place: Place) =>
  place.plannedDay != null && place.plannedDay >= 1 && place.plannedDay <= tripDayCount(trip) ? place.plannedDay : undefined;

const dayOf = (trip: Trip, p: Place) => (p.reachedAt != null ? dayNumber(trip, p.reachedAt) : plannedDayOf(trip, p));
// A day shows its own places (reached ones by the day reached), then any-day ones; other days are hidden.
export function placesForDay(trip: Trip, day: DayFilter) {
  if (day === 'all') return { planned: sortPlaces(trip.places), anyDay: [] as Place[] };
  return {
    planned: sortPlaces(trip.places.filter((p) => dayOf(trip, p) === day)),
    anyDay: sortPlaces(trip.places.filter((p) => dayOf(trip, p) == null)),
  };
}

export const defaultDayFilter = (trip: Trip, now = Date.now()): DayFilter =>
  tsToLocalDay(now) < isoToDay(trip.startDate) ? 'all' : currentDay(trip, now);

// One section per trip day, places in planned order (else order added), visits and food mixed.
export function itinerary(trip: Trip) {
  const byAdded = (ps: Place[]) => [...ps].sort(byPlan);
  return {
    days: Array.from({ length: tripDayCount(trip) }, (_, i) => ({
      day: i + 1,
      places: byAdded(trip.places.filter((p) => dayOf(trip, p) === i + 1)),
    })),
    anyDay: byAdded(trip.places.filter((p) => dayOf(trip, p) == null)),
  };
}

const rad = (d: number) => (d * Math.PI) / 180;
// Great-circle distance.
export function distanceKm(a: LatLng, b: LatLng) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const NEARBY_KM = 1.5;
// Unreached any-day places within NEARBY_KM of something on this day, closest first.
export function nearbyFor(trip: Trip, day: DayFilter, limit = 3) {
  if (day === 'all') return [];
  const onDay = trip.places.filter((p) => dayOf(trip, p) === day);
  if (onDay.length === 0) return [];
  return trip.places
    .filter((p) => p.reachedAt == null && plannedDayOf(trip, p) == null)
    .map((place) => onDay
      .map((from) => ({ place, from, km: distanceKm(from, place) }))
      .reduce((a, b) => (b.km < a.km ? b : a)))
    .filter((s) => s.km <= NEARBY_KM)
    .sort((a, b) => a.km - b.km)
    .slice(0, limit);
}

// Puts `ids` on `day` (undefined = any day) in that order; reached places keep their day.
export const arrangeDay = (places: Place[], day: number | undefined, ids: string[]) =>
  places.map((p) => {
    const i = ids.indexOf(p.id);
    if (i < 0) return p;
    return p.reachedAt != null ? { ...p, order: i } : { ...p, plannedDay: day, order: i };
  });
