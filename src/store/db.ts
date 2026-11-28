import { clear, delMany, get, set } from 'idb-keyval';
import type { Trip } from '../model/types';

const TRIP_KEY = 'trip';
const photoKey = (id: string) => `photo:${id}`;

// Stored as bytes, not Blob: Blob structured cloning is unreliable across environments.
interface StoredPhoto {
  type: string;
  data: ArrayBuffer;
}

export const loadTrip = async () => (await get<Trip>(TRIP_KEY)) ?? null;

export const saveTrip = (trip: Trip) => set(TRIP_KEY, trip);

export async function putPhoto(blob: Blob, id: string = crypto.randomUUID()) {
  const stored: StoredPhoto = { type: blob.type, data: await blob.arrayBuffer() };
  await set(photoKey(id), stored);
  return id;
}

export async function getPhoto(id: string) {
  const stored = await get<StoredPhoto>(photoKey(id));
  return stored ? new Blob([stored.data], { type: stored.type }) : undefined;
}

export const deletePhotos = (ids: string[]) => delMany(ids.map(photoKey));

export const clearAll = () => clear();
