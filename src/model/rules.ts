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

export const sortPlaces = (places: Place[]) => [
  ...places.filter((p) => p.reachedAt == null).sort((a, b) => a.createdAt - b.createdAt),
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

// One section per trip day, places in the order added, visits and food mixed.
export function itinerary(trip: Trip) {
  const byAdded = (ps: Place[]) => [...ps].sort((a, b) => a.createdAt - b.createdAt);
  return {
    days: Array.from({ length: tripDayCount(trip) }, (_, i) => ({
      day: i + 1,
      places: byAdded(trip.places.filter((p) => dayOf(trip, p) === i + 1)),
    })),
    anyDay: byAdded(trip.places.filter((p) => dayOf(trip, p) == null)),
  };
}
