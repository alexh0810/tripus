// @vitest-environment node
import 'fake-indexeddb/auto';
import { clearAll, deletePhotos, getPhoto, loadTrip, putPhoto, saveTrip } from './db';
import type { Trip } from '../model/types';

const trip: Trip = {
  id: 't', destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
  home: { address: 'Torstraße 1', lat: 52.53, lng: 13.4 }, players: [], places: [],
};

beforeEach(() => clearAll());

test('loadTrip is null before anything is saved', async () => {
  expect(await loadTrip()).toBeNull();
});

test('saveTrip then loadTrip returns the same trip', async () => {
  await saveTrip(trip);
  expect(await loadTrip()).toEqual(trip);
});

test('photos round-trip with their bytes and type', async () => {
  const id = await putPhoto(new Blob(['abc'], { type: 'image/jpeg' }));
  const back = await getPhoto(id);
  expect(back?.type).toBe('image/jpeg');
  expect(await back?.text()).toBe('abc');
});

test('putPhoto keeps a given id and deletePhotos removes it', async () => {
  await putPhoto(new Blob(['x']), 'fixed');
  expect(await getPhoto('fixed')).toBeDefined();
  await deletePhotos(['fixed']);
  expect(await getPhoto('fixed')).toBeUndefined();
});
