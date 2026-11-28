import type { Trip } from '../model/types';
import { clearAll, getPhoto, putPhoto, saveTrip } from '../store/db';
import { base64ToBlob, blobToBase64 } from '../platform/base64';
import { shareOrDownload } from '../platform/share';

export const BACKUP_VERSION = 1;

export interface Backup {
  version: typeof BACKUP_VERSION;
  trip: Trip;
  photos: Record<string, { type: string; data: string }>;
}

const allPhotoIds = (trip: Trip) => [
  ...trip.places.flatMap((p) => p.photoIds),
  ...trip.players.flatMap((p) => (p.avatarPhotoId ? [p.avatarPhotoId] : [])),
];

export async function makeBackup(trip: Trip): Promise<Backup> {
  const photos: Backup['photos'] = {};
  for (const id of allPhotoIds(trip)) {
    const blob = await getPhoto(id);
    if (blob) photos[id] = { type: blob.type, data: await blobToBase64(blob) };
  }
  return { version: BACKUP_VERSION, trip, photos };
}

export function parseBackup(text: string): Backup {
  let data: Partial<Backup>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Not a Trip Quest backup');
  }
  const ok = data?.version === BACKUP_VERSION && Array.isArray(data.trip?.places) && Array.isArray(data.trip?.players)
    && typeof data.photos === 'object' && data.photos !== null;
  if (!ok) throw new Error('Not a Trip Quest backup');
  return data as Backup;
}

export async function exportBackup(trip: Trip) {
  const date = new Date().toISOString().slice(0, 10);
  const name = `trip-quest-${trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${date}.json`;
  await shareOrDownload(new File([JSON.stringify(await makeBackup(trip))], name, { type: 'application/json' }));
}

export async function importBackup(file: File): Promise<Trip> {
  const backup = parseBackup(await file.text()); // throws before anything is touched
  await clearAll();
  for (const [id, photo] of Object.entries(backup.photos)) await putPhoto(base64ToBlob(photo.data, photo.type), id);
  await saveTrip(backup.trip);
  return backup.trip;
}
