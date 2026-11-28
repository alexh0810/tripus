import { describe, expect, it } from 'vitest';
import { at, makePlace, makeTrip } from './fixtures';
import { fakeStore } from './fakeStore';

describe('test fixtures', () => {
  it('builds a Berlin trip with two players', () => {
    const trip = makeTrip({ places: [makePlace({ id: 'a', name: 'Curry 36' })] });
    expect(trip.players.map(p => p.name)).toEqual(['Alex', 'Sam']);
    expect(trip.places[0]).toMatchObject({ id: 'a', category: 'visit', memory: '', photoIds: [] });
  });

  it('at() uses local time', () => {
    expect(new Date(at('2026-12-05', '10:00')).getHours()).toBe(10);
  });

  it('fakeStore.addPlace returns a full Place', async () => {
    const store = fakeStore(makeTrip());
    const place = await store.addPlace({ category: 'eat', name: 'X', note: '', address: '', lat: 1, lng: 2 });
    expect(place).toMatchObject({ name: 'X', memory: '', photoIds: [] });
  });

  it('fakeStore.createTrip returns the trip with numbered players', async () => {
    const store = fakeStore(null);
    const trip = await store.createTrip({
      destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
      home: { address: 'Torstraße 1', lat: 52.53, lng: 13.4 }, players: [{ name: 'Alex' }, { name: 'Sam' }],
    });
    expect(trip.players.map(p => [p.id, p.color])).toEqual([['p1', '#92140C'], ['p2', '#111D4A']]);
  });
});
