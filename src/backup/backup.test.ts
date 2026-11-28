// @vitest-environment node
import 'fake-indexeddb/auto';
import { importBackup, makeBackup, parseBackup } from './backup';
import { clearAll, getPhoto, loadTrip, putPhoto, saveTrip } from '../store/db';
import type { Trip } from '../model/types';

const trip = (photoId: string, avatarId: string): Trip => ({
  id: 't', destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
  home: { address: 'Torstraße 1', lat: 52.53, lng: 13.4 },
  players: [{ id: 'p', name: 'Alex', color: '#FF6B35', avatarPhotoId: avatarId }],
  places: [{ id: 'a', category: 'visit', name: 'Tor', note: '', address: 'Pariser Platz', lat: 52.5, lng: 13.3,
    createdAt: 1, reachedAt: 2, memory: 'Sunset!', photoIds: [photoId] }],
});

beforeEach(() => clearAll());

test('export then import restores the trip and every photo', async () => {
  const photoId = await putPhoto(new Blob(['photo-bytes'], { type: 'image/jpeg' }));
  const avatarId = await putPhoto(new Blob(['face'], { type: 'image/jpeg' }));
  const original = trip(photoId, avatarId);
  await saveTrip(original);

  const text = JSON.stringify(await makeBackup(original));
  await clearAll();
  const restored = await importBackup(new File([text], 'backup.json'));

  expect(restored).toEqual(original);
  expect(await loadTrip()).toEqual(original);
  expect(await (await getPhoto(photoId))?.text()).toBe('photo-bytes');
  expect(await (await getPhoto(avatarId))?.text()).toBe('face');
});

test('rejects files that are not a backup, and leaves the trip alone', async () => {
  await saveTrip(trip('x', 'y'));
  expect(() => parseBackup('{"hello":1}')).toThrow('Not a Trip Quest backup');
  expect(() => parseBackup('not json')).toThrow('Not a Trip Quest backup');
  await expect(importBackup(new File(['{"version":99}'], 'b.json'))).rejects.toThrow('Not a Trip Quest backup');
  expect((await loadTrip())?.id).toBe('t');
});
