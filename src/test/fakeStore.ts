import { vi } from 'vitest';
import { PLAYER_COLORS, type NewTripInput, type Trip } from '../model/types';
import type { Store } from '../screens/types';

// createTrip resolves to the Trip: contract request 1 in the plan header.
export function fakeStore(trip: Trip | null, over: Partial<Store> = {}): Store {
  return {
    trip,
    ready: true,
    storageWarning: false,
    createTrip: vi.fn(async (input: NewTripInput): Promise<Trip> => ({
      ...input,
      id: 't-new',
      players: input.players.map((p, i) => ({ id: `p${i + 1}`, name: p.name, color: PLAYER_COLORS[i % PLAYER_COLORS.length] })),
      places: [],
    })),
    updateTrip: vi.fn(async () => {}),
    addPlace: vi.fn(async (input: Parameters<Store['addPlace']>[0]) => ({
      ...input, id: 'new-place', createdAt: Date.now(), memory: '', photoIds: [],
    })),
    updatePlace: vi.fn(async () => {}),
    arrange: vi.fn(async () => {}),
    deletePlace: vi.fn(async () => {}),
    toggleReached: vi.fn(async () => {}),
    setMemory: vi.fn(async () => {}),
    addPhotos: vi.fn(async () => {}),
    deletePhoto: vi.fn(async () => {}),
    setAvatar: vi.fn(async () => {}),
    ...over,
  } as Store;
}
