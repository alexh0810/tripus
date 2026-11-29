import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MEMORY_MAX, PLAYER_COLORS, type NewPlaceInput, type NewTripInput, type Place, type Trip } from '../model/types';
import { arrangeDay } from '../model/rules';
import { deletePhotos, loadTrip, putPhoto, saveTrip } from './db';
import { AVATAR_MAX, PHOTO_MAX, resizeImage } from '../photos/resize';
import { isStorageNearlyFull } from '../platform/storage';

export interface TripApi {
  trip: Trip | null;
  ready: boolean;
  storageWarning: boolean;
  createTrip(input: NewTripInput): Promise<Trip>;
  updateTrip(patch: Partial<Omit<Trip, 'id' | 'places'>>): Promise<void>;
  addPlace(input: NewPlaceInput): Promise<Place>;
  updatePlace(id: string, patch: Partial<Omit<Place, 'id'>>): Promise<void>;
  arrange(day: number | undefined, ids: string[]): Promise<void>;
  deletePlace(id: string): Promise<void>;
  toggleReached(id: string): Promise<void>;
  setMemory(id: string, text: string): Promise<void>;
  addPhotos(placeId: string, files: File[]): Promise<void>;
  deletePhoto(placeId: string, photoId: string): Promise<void>;
  setAvatar(playerId: string, file: File): Promise<void>;
}

const TripContext = createContext<TripApi | null>(null);
const uid = () => crypto.randomUUID();

export function TripProvider({ children, now = Date.now }: { children: ReactNode; now?: () => number }) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const current = useRef<Trip | null>(null);

  useEffect(() => {
    loadTrip().then((t) => {
      current.current = t;
      setTrip(t);
      setReady(true);
    });
    isStorageNearlyFull().then(setStorageWarning);
  }, []);

  const api = useMemo(() => {
    const commit = async (next: Trip) => {
      current.current = next;
      setTrip(next);
      await saveTrip(next);
    };
    const need = () => {
      if (!current.current) throw new Error('Create a trip first');
      return current.current;
    };
    const mapPlaces = (fn: (places: Place[]) => Place[]) => commit({ ...need(), places: fn(need().places) });
    const patchPlace = (id: string, fn: (p: Place) => Place) => mapPlaces((ps) => ps.map((p) => (p.id === id ? fn(p) : p)));

    return {
      async createTrip(input: NewTripInput) {
        await navigator.storage?.persist?.();
        const trip: Trip = {
          ...input,
          id: uid(),
          players: input.players.map((p, i) => ({ id: uid(), name: p.name, color: PLAYER_COLORS[i % PLAYER_COLORS.length] })),
          places: [],
        };
        await commit(trip);
        return trip;
      },
      updateTrip: (patch: Partial<Omit<Trip, 'id' | 'places'>>) => commit({ ...need(), ...patch }),
      async addPlace(input: NewPlaceInput) {
        const place: Place = { ...input, id: uid(), createdAt: now(), memory: '', photoIds: [] };
        await mapPlaces((ps) => [...ps, place]);
        return place;
      },
      // A place moved to another day drops its old position and goes to the end there.
      updatePlace: (id: string, patch: Partial<Omit<Place, 'id'>>) => patchPlace(id, (p) =>
        'plannedDay' in patch && patch.plannedDay !== p.plannedDay ? { ...p, order: undefined, ...patch } : { ...p, ...patch }),
      arrange: (day: number | undefined, ids: string[]) => mapPlaces((ps) => arrangeDay(ps, day, ids)),
      async deletePlace(id: string) {
        const gone = need().places.find((p) => p.id === id);
        await mapPlaces((ps) => ps.filter((p) => p.id !== id));
        if (gone) await deletePhotos(gone.photoIds);
      },
      toggleReached: (id: string) =>
        patchPlace(id, (p) => (p.reachedAt != null ? { ...p, reachedAt: undefined } : { ...p, reachedAt: now() })),
      setMemory: (id: string, text: string) => patchPlace(id, (p) => ({ ...p, memory: text.slice(0, MEMORY_MAX) })),
      async addPhotos(placeId: string, files: File[]) {
        setStorageWarning(await isStorageNearlyFull());
        const ids: string[] = [];
        // The trip only points at photos once all of them are stored.
        for (const file of files) ids.push(await putPhoto(await resizeImage(file, PHOTO_MAX)));
        await patchPlace(placeId, (p) => ({ ...p, photoIds: [...p.photoIds, ...ids] }));
      },
      async deletePhoto(placeId: string, photoId: string) {
        // Unlink first: a leftover blob costs space, a dangling id breaks the grid.
        await patchPlace(placeId, (p) => ({ ...p, photoIds: p.photoIds.filter((x) => x !== photoId) }));
        await deletePhotos([photoId]);
      },
      async setAvatar(playerId: string, file: File) {
        const id = await putPhoto(await resizeImage(file, AVATAR_MAX));
        const t = need();
        const old = t.players.find((p) => p.id === playerId)?.avatarPhotoId;
        await commit({ ...t, players: t.players.map((p) => (p.id === playerId ? { ...p, avatarPhotoId: id } : p)) });
        if (old) await deletePhotos([old]);
      },
    };
  }, [now]);

  const value = useMemo<TripApi>(() => ({ trip, ready, storageWarning, ...api }), [trip, ready, storageWarning, api]);
  return createElement(TripContext.Provider, { value }, children);
}

export function useTrip() {
  const api = useContext(TripContext);
  if (!api) throw new Error('useTrip must be used inside <TripProvider>');
  return api;
}
