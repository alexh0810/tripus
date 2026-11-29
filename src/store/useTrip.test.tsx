import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { TripProvider, useTrip } from './useTrip';
import type { Trip } from '../model/types';

const photos = new Map<string, Blob>();
vi.mock('./db', () => {
  let saved: unknown = null;
  return {
    loadTrip: async () => saved,
    saveTrip: async (t: unknown) => { saved = t; },
    putPhoto: async (b: Blob, id = `ph${photos.size + 1}-${Math.random()}`) => { photos.set(id, b); return id; },
    getPhoto: async (id: string) => photos.get(id),
    deletePhotos: async (ids: string[]) => { ids.forEach((i) => photos.delete(i)); },
    clearAll: async () => { saved = null; photos.clear(); },
  };
});
vi.mock('../photos/resize', () => ({ resizeImage: async (f: Blob) => f, PHOTO_MAX: 1600, AVATAR_MAX: 256 }));
vi.mock('../platform/storage', () => ({ isStorageNearlyFull: async () => false }));

let clock = 1000;
const now = () => clock;
const wrapper = ({ children }: { children: ReactNode }) => <TripProvider now={now}>{children}</TripProvider>;

let setupResult: Trip | undefined;
async function setup() {
  const hook = renderHook(() => useTrip(), { wrapper });
  await waitFor(() => expect(hook.result.current.ready).toBe(true));
  await act(async () => { setupResult = await hook.result.current.createTrip({
    destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
    home: { address: 'Torstraße 1', lat: 52.53, lng: 13.4 },
    players: [{ name: 'Alex' }, { name: 'Sam' }],
  }); });
  return hook;
}

const newPlace = { category: 'eat' as const, name: 'Curry 36', note: '', address: 'Mehringdamm 36', lat: 52.49, lng: 13.38 };

beforeEach(async () => {
  clock = 1000;
  await (await import('./db')).clearAll();
});

test('createTrip assigns ids and ring colours in order, and returns the trip', async () => {
  const { result } = await setup();
  expect(result.current.trip?.players.map((p) => p.color)).toEqual(['#92140C', '#111D4A']);
  expect(setupResult?.id).toBe(result.current.trip?.id);
  expect(result.current.trip?.places).toEqual([]);
});

test('the trip survives a reload', async () => {
  await setup();
  const again = renderHook(() => useTrip(), { wrapper });
  await waitFor(() => expect(again.result.current.trip?.destination).toBe('Berlin'));
});

test('toggleReached stamps the time, and a second toggle clears it', async () => {
  const { result } = await setup();
  let id = '';
  await act(async () => { id = (await result.current.addPlace(newPlace)).id; });
  clock = 5000;
  await act(() => result.current.toggleReached(id));
  expect(result.current.trip?.places[0].reachedAt).toBe(5000);
  await act(() => result.current.toggleReached(id));
  expect(result.current.trip?.places[0].reachedAt).toBeUndefined();
});

test('setMemory cuts the note at 200 characters', async () => {
  const { result } = await setup();
  let id = '';
  await act(async () => { id = (await result.current.addPlace(newPlace)).id; });
  await act(() => result.current.setMemory(id, 'a'.repeat(250)));
  expect(result.current.trip?.places[0].memory).toHaveLength(200);
});

test('addPhotos stores each photo and deletePlace removes them', async () => {
  const { result } = await setup();
  let id = '';
  await act(async () => { id = (await result.current.addPlace(newPlace)).id; });
  await act(() => result.current.addPhotos(id, [new File(['1'], 'a.jpg'), new File(['2'], 'b.jpg')]));
  expect(result.current.trip?.places[0].photoIds).toHaveLength(2);
  expect(photos.size).toBe(2);
  await act(() => result.current.deletePlace(id));
  expect(result.current.trip?.places).toEqual([]);
  expect(photos.size).toBe(0);
});

test('deletePhoto removes one photo from the place and from storage', async () => {
  const { result } = await setup();
  let id = '';
  await act(async () => { id = (await result.current.addPlace(newPlace)).id; });
  await act(() => result.current.addPhotos(id, [new File(['1'], 'a.jpg'), new File(['2'], 'b.jpg')]));
  const [first, second] = result.current.trip!.places[0].photoIds;
  await act(() => result.current.deletePhoto(id, first));
  expect(result.current.trip?.places[0].photoIds).toEqual([second]);
  expect(photos.size).toBe(1);
});

test('setAvatar replaces the old avatar photo', async () => {
  const { result } = await setup();
  const playerId = result.current.trip!.players[0].id;
  await act(() => result.current.setAvatar(playerId, new File(['1'], 'me.jpg')));
  const first = result.current.trip!.players[0].avatarPhotoId!;
  await act(() => result.current.setAvatar(playerId, new File(['2'], 'me2.jpg')));
  expect(result.current.trip!.players[0].avatarPhotoId).not.toBe(first);
  expect(photos.has(first)).toBe(false);
});

test('arrange saves day and order, and changing a day later drops the old order', async () => {
  const { result } = await setup();
  let a = '', b = '';
  await act(async () => {
    a = (await result.current.addPlace(newPlace)).id;
    b = (await result.current.addPlace(newPlace)).id;
  });
  await act(() => result.current.arrange(2, [b, a]));
  const find = (id: string) => result.current.trip!.places.find(p => p.id === id)!;
  expect([find(b).plannedDay, find(b).order, find(a).order]).toEqual([2, 0, 1]);
  await act(() => result.current.updatePlace(b, { plannedDay: 3 }));
  expect([find(b).plannedDay, find(b).order]).toEqual([3, undefined]);
  await act(() => result.current.updatePlace(a, { note: 'x' }));
  expect(find(a).order).toBe(1);
});
