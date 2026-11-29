import { currentDay, defaultDayFilter, arrangeDay, itinerary, nearbyFor, placesForDay, plannedDayOf, dayNumber, mapsUrl, reachedInOrder, sortPlaces, tokenPosition, trailPoints, tripDayCount } from './rules';
import type { Place, Trip } from './types';

const place = (over: Partial<Place>): Place => ({
  id: 'x', category: 'visit', name: 'Place', note: '', address: 'Addr', lat: 52.5, lng: 13.4,
  createdAt: 0, memory: '', photoIds: [], ...over,
});

const trip = (places: Place[] = []): Trip => ({
  id: 't', destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
  home: { address: 'Torstraße 1', lat: 52.53, lng: 13.40 }, players: [], places,
});

const local = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();

test('tripDayCount counts both ends', () => {
  expect(tripDayCount(trip())).toBe(6);
});

test('dayNumber uses the local calendar date', () => {
  expect(dayNumber(trip(), local(2026, 12, 5, 0, 1))).toBe(1);
  expect(dayNumber(trip(), local(2026, 12, 6, 23, 59))).toBe(2);
  expect(dayNumber(trip(), local(2026, 12, 7, 0, 0))).toBe(3);
});

test('dayNumber stays inside the trip', () => {
  expect(dayNumber(trip(), local(2026, 11, 28))).toBe(1);
  expect(dayNumber(trip(), local(2026, 12, 12))).toBe(6);
});

test('currentDay clamps to the trip range', () => {
  expect(currentDay(trip(), local(2026, 11, 28))).toBe(1);
  expect(currentDay(trip(), local(2026, 12, 8))).toBe(4);
  expect(currentDay(trip(), local(2027, 1, 1))).toBe(6);
});

test('token sits at Home until a place is reached, then at the latest one', () => {
  expect(tokenPosition(trip())).toEqual({ lat: 52.53, lng: 13.40 });
  const t = trip([
    place({ id: 'a', lat: 1, lng: 1, reachedAt: 100 }),
    place({ id: 'b', lat: 2, lng: 2, reachedAt: 300 }),
    place({ id: 'c', lat: 3, lng: 3, reachedAt: 200 }),
  ]);
  expect(tokenPosition(t)).toEqual({ lat: 2, lng: 2 });
});

test('trail starts at Home and follows reached order', () => {
  const t = trip([
    place({ id: 'a', lat: 1, lng: 1, reachedAt: 200 }),
    place({ id: 'b', lat: 2, lng: 2 }),
    place({ id: 'c', lat: 3, lng: 3, reachedAt: 100 }),
  ]);
  expect(trailPoints(t)).toEqual([{ lat: 52.53, lng: 13.40 }, { lat: 3, lng: 3 }, { lat: 1, lng: 1 }]);
  expect(reachedInOrder(t.places).map((p) => p.id)).toEqual(['c', 'a']);
});

test('list order: unreached by creation, then reached newest first', () => {
  const sorted = sortPlaces([
    place({ id: 'r1', createdAt: 1, reachedAt: 10 }),
    place({ id: 'u2', createdAt: 5 }),
    place({ id: 'r2', createdAt: 2, reachedAt: 20 }),
    place({ id: 'u1', createdAt: 3 }),
  ]);
  expect(sorted.map((p) => p.id)).toEqual(['u1', 'u2', 'r2', 'r1']);
});

test('mapsUrl encodes name and address', () => {
  expect(mapsUrl(place({ name: "Mustafa's Gemüse Kebap", address: 'Mehringdamm 32, 10961 Berlin' })))
    .toBe('https://www.google.com/maps/search/?api=1&query=Mustafa\'s%20Gem%C3%BCse%20Kebap%2C%20Mehringdamm%2032%2C%2010961%20Berlin');
});

test('plannedDayOf ignores days outside the trip', () => {
  expect(plannedDayOf(trip(), place({ plannedDay: 2 }))).toBe(2);
  expect(plannedDayOf(trip(), place({ plannedDay: 9 }))).toBeUndefined();
  expect(plannedDayOf(trip(), place({}))).toBeUndefined();
});

test('placesForDay: that day first, then any-day places, other days hidden', () => {
  const t = trip([
    place({ id: 'd2', plannedDay: 2, createdAt: 1 }),
    place({ id: 'any', createdAt: 2 }),
    place({ id: 'd3', plannedDay: 3, createdAt: 3 }),
    place({ id: 'd2done', plannedDay: 3, createdAt: 4, reachedAt: new Date('2026-12-06T12:00').getTime() }),
    place({ id: 'gone', plannedDay: 9, createdAt: 5 }),
    place({ id: 'd1done', createdAt: 6, reachedAt: new Date('2026-12-05T12:00').getTime() }),
  ]);
  // A reached place belongs to the day it was reached, whatever was planned.
  const d2 = placesForDay(t, 2);
  expect(d2.planned.map((p) => p.id)).toEqual(['d2', 'd2done']);
  expect(d2.anyDay.map((p) => p.id)).toEqual(['any', 'gone']);
  const all = placesForDay(t, 'all');
  expect(all.planned.map((p) => p.id)).toEqual(['d2', 'any', 'd3', 'gone', 'd2done', 'd1done']);
  expect(all.anyDay).toEqual([]);
});

test('defaultDayFilter: all before the trip, today during it', () => {
  expect(defaultDayFilter(trip(), local(2026, 11, 28))).toBe('all');
  expect(defaultDayFilter(trip(), local(2026, 12, 7))).toBe(3);
  expect(defaultDayFilter(trip(), local(2027, 1, 1))).toBe(6);
});

test('itinerary: every trip day in order with places in added order, then any-day places', () => {
  const t = trip([
    place({ id: 'eat2', category: 'eat', plannedDay: 2, createdAt: 5 }),
    place({ id: 'any', createdAt: 2 }),
    place({ id: 'v2', plannedDay: 2, createdAt: 1 }),
    place({ id: 'done1', plannedDay: 4, createdAt: 3, reachedAt: new Date('2026-12-05T12:00').getTime() }),
    place({ id: 'gone', plannedDay: 9, createdAt: 4 }),
  ]);
  const it = itinerary(t);
  expect(it.days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(it.days[0].places.map((p) => p.id)).toEqual(['done1']);
  expect(it.days[1].places.map((p) => p.id)).toEqual(['v2', 'eat2']);
  expect(it.days[3].places).toEqual([]);
  expect(it.anyDay.map((p) => p.id)).toEqual(['any', 'gone']);
});

test('nearbyFor suggests close any-day places, nearest first, max 3', () => {
  const anchor = place({ id: 'a', name: 'Reichstag', plannedDay: 1, lat: 52.5186, lng: 13.3762 });
  const t = trip([
    anchor,
    place({ id: 'far', lat: 52.48, lng: 13.42 }),
    place({ id: 'n2', lat: 52.5186, lng: 13.3862 }), // ~680 m
    place({ id: 'n1', lat: 52.5186, lng: 13.3812 }), // ~340 m
    place({ id: 'other', plannedDay: 2, lat: 52.5187, lng: 13.3763 }),
    place({ id: 'done', reachedAt: local(2026, 12, 8), lat: 52.5187, lng: 13.3763 }),
    place({ id: 'n3', lat: 52.5186, lng: 13.3912 }),
    place({ id: 'n4', lat: 52.5186, lng: 13.3962 }),
  ]);
  const s = nearbyFor(t, 1);
  expect(s.map(x => x.place.id)).toEqual(['n1', 'n2', 'n3']);
  expect(s[0].from.name).toBe('Reichstag');
  expect(s[0].km).toBeCloseTo(0.34, 1);
});

test('nearbyFor is empty for a day with no places or for all', () => {
  const t = trip([place({ id: 'a' })]);
  expect(nearbyFor(t, 1)).toEqual([]);
  expect(nearbyFor(t, 'all')).toEqual([]);
});

test('arrangeDay sets day and position, reached places keep their day', () => {
  const ps = [
    place({ id: 'a', plannedDay: 2, order: 0 }),
    place({ id: 'b' }),
    place({ id: 'r', plannedDay: 3, reachedAt: 5 }),
    place({ id: 'z', plannedDay: 4 }),
  ];
  const out = arrangeDay(ps, 1, ['b', 'r', 'a']);
  expect(out.map(p => [p.id, p.plannedDay, p.order])).toEqual([['a', 1, 2], ['b', 1, 0], ['r', 3, 1], ['z', 4, undefined]]);
});

test('itinerary and sortPlaces follow the dragged order, unordered ones after by added', () => {
  const t = trip([
    place({ id: 'old', plannedDay: 1, createdAt: 1 }),
    place({ id: 'second', plannedDay: 1, createdAt: 2, order: 1 }),
    place({ id: 'first', plannedDay: 1, createdAt: 3, order: 0 }),
  ]);
  expect(itinerary(t).days[0].places.map(p => p.id)).toEqual(['first', 'second', 'old']);
  expect(sortPlaces(t.places).map(p => p.id)).toEqual(['first', 'second', 'old']);
});
