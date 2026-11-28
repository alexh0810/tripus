import type { Place, Trip } from '../model/types';

export function at(date: string, time = '12:00'): number {
  return new Date(`${date}T${time}:00`).getTime();
}

export function makePlace(p: Partial<Place> & Pick<Place, 'id' | 'name'>): Place {
  return {
    category: 'visit',
    note: '',
    address: 'Pariser Platz, 10117 Berlin',
    lat: 52.5163,
    lng: 13.3777,
    createdAt: 1,
    memory: '',
    photoIds: [],
    ...p,
  };
}

export function makeTrip(over: Partial<Trip> = {}): Trip {
  return {
    id: 't1',
    destination: 'Berlin',
    startDate: '2026-12-05',
    endDate: '2026-12-10',
    home: { address: 'Torstraße 1, 10119 Berlin', lat: 52.5291, lng: 13.4013 },
    players: [
      { id: 'p1', name: 'Alex', color: '#FF6B35' },
      { id: 'p2', name: 'Sam', color: '#1A659E' },
    ],
    places: [],
    ...over,
  };
}
