import type { LatLng, Place, Trip } from './types';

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
