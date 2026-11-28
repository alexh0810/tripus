# TripUs Master Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the TripUs phone web app: project scaffold, data model, on-device storage, trip rules, address lookup, photo resizing, recap file, backup, installable app shell and hosting. The UI half lives in `docs/superpowers/plans/2026-11-28-trip-quest-ui.md`.

**Architecture:** React + Vite single-page app. All state lives in one `Trip` object plus photo blobs in IndexedDB (via `idb-keyval`), exposed to screens through a `TripProvider` context and the `useTrip()` hook. Pure functions in `src/model/rules.ts` hold every game rule so they can be unit tested without React.

**Tech Stack:** Vite, React 18, TypeScript, Tailwind CSS v4, idb-keyval, vite-plugin-pwa, MapLibre GL (used by the UI plan), Vitest + Testing Library + jsdom + fake-indexeddb.

**Spec:** `docs/superpowers/specs/2026-11-28-trip-quest-design.md` (read it before starting). Prototype for look and copy: `docs/prototype/trip-quest-prototype.dc.html`.

## Global Constraints

- No server. Trip data and photos never leave the phone, except the recap/backup files the user shares and the address text sent to Nominatim.
- Runtime dependencies are limited to: `react`, `react-dom`, `idb-keyval`, `maplibre-gl`. Add none without a written reason in the task.
- Node 20 or newer.
- Photos resized to max 1600px long edge, JPEG quality 0.8. Avatars 256px. Recap photos 1000px.
- Memory note max 200 characters (`MEMORY_MAX`).
- Player ring colours cycle `#FF6B35`, `#1A659E`, `#004E89`, `#F7C59F` (`PLAYER_COLORS`).
- Palette, fonts and contrast rules: spec § Visual style. All text and icon colours pass WCAG AA.
- Nominatim: at most 1 request per second.
- Commit messages are plain, one line, with no co-author trailer.

## Build order

1. Master Tasks 1–5 (scaffold, rules, storage, photos, store). The UI plan depends on these.
2. Then, in parallel: UI plan tasks, and Master Tasks 6–9.
3. Master Task 10 (hosting), then Master Task 11 (integration and phone walkthrough).

## Contract (shared with the UI plan)

The UI plan consumes these exact names. Changing one means updating both plans.

| File | Exports |
|------|---------|
| `src/model/types.ts` | `Category`, `LatLng`, `Player`, `Place`, `Trip`, `NewTripInput`, `NewPlaceInput`, `PLAYER_COLORS`, `MEMORY_MAX` |
| `src/model/rules.ts` | `tripDayCount`, `dayNumber`, `currentDay`, `reachedInOrder`, `tokenPosition`, `trailPoints`, `sortPlaces`, `mapsUrl` |
| `src/store/useTrip.ts` | `TripProvider` (wraps `<App/>` in `main.tsx`), `useTrip()` |
| `src/store/usePhotoUrl.ts` | `usePhotoUrl(photoId?)` |
| `src/geo/geocode.ts` | `geocode(address, near)` |
| `src/recap/buildRecap.ts` | `shareRecap(trip)` |
| `src/backup/backup.ts` | `exportBackup(trip)`, `importBackup(file)` (resolves to the imported `Trip`; caller then calls `location.reload()`) |
| `src/platform/install.ts` | `shouldShowInstallBanner(dismissed)` |

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css` (via Vite template, then edited)
- Create: `src/test/setup.ts`
- Modify: `.gitignore`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: `npm test`, `npm run build`, `npm run dev`; Tailwind loaded from `src/index.css`.

- [ ] **Step 1: Generate the Vite React TypeScript app into the existing folder**

Scaffold in a scratch folder so the existing `docs/` is never at risk, then copy it in (everything except `README.md`; append its `.gitignore` to ours):
```bash
npm create vite@latest vite-tmp -- --template react-ts --no-interactive
```
Then, in `/Users/alex/trip-quest`:
```bash
npm install
npm install idb-keyval maplibre-gl
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event fake-indexeddb
```

- [ ] **Step 2: Replace `vite.config.ts`**

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
});
```
In `tsconfig.app.json`, set `"types": ["vite/client", "vitest/globals", "@testing-library/jest-dom"]` so `test`, `expect` and `vi` type-check without imports.

- [ ] **Step 3: Create `src/test/setup.ts`**

```ts
import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 4: Replace `src/index.css` and `src/App.tsx`, delete template leftovers**

`src/index.css`:
```css
@import "tailwindcss";
```
(The UI plan adds the `@theme` block.)

`src/App.tsx`:
```tsx
export default function App() {
  return <h1>TripUs</h1>;
}
```
Delete `src/App.css` and `src/assets/react.svg`, and remove their imports from `src/main.tsx` if present.

- [ ] **Step 5: Add test script and gitignore lines**

In `package.json` `scripts`, add `"test": "vitest run"`. Make sure `.gitignore` contains `node_modules/`, `dist/`, `.superpowers/`.

- [ ] **Step 6: Write the smoke test `src/App.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the app name', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'TripUs' })).toBeInTheDocument();
});
```

- [ ] **Step 7: Run tests and build**

Run: `npm test && npm run build`
Expected: 1 test passes; build writes `dist/`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "Scaffold Vite React app with Tailwind and Vitest"
```

---

### Task 2: Data types and trip rules

**Files:**
- Create: `src/model/types.ts`, `src/model/rules.ts`
- Test: `src/model/rules.test.ts`

**Interfaces:**
- Produces: everything in the Contract rows for `types.ts` and `rules.ts`.

- [ ] **Step 1: Create `src/model/types.ts`**

```ts
export type Category = 'visit' | 'eat';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  avatarPhotoId?: string;
}

export interface Place extends LatLng {
  id: string;
  category: Category;
  name: string;
  note: string;
  address: string;
  createdAt: number;
  reachedAt?: number;
  memory: string;
  photoIds: string[];
}

export interface Trip {
  id: string;
  destination: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  home: LatLng & { address: string };
  players: Player[];
  places: Place[];
}

export interface NewTripInput {
  destination: string;
  startDate: string;
  endDate: string;
  home: LatLng & { address: string };
  players: { name: string }[];
}

export interface NewPlaceInput extends LatLng {
  category: Category;
  name: string;
  note: string;
  address: string;
}

export const PLAYER_COLORS = ['#FF6B35', '#1A659E', '#004E89', '#F7C59F'];
export const MEMORY_MAX = 200;
```

- [ ] **Step 2: Write the failing tests `src/model/rules.test.ts`**

```ts
import { currentDay, dayNumber, mapsUrl, reachedInOrder, sortPlaces, tokenPosition, trailPoints, tripDayCount } from './rules';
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

test('dayNumber can fall outside the trip', () => {
  expect(dayNumber(trip(), local(2026, 12, 4))).toBe(0);
  expect(dayNumber(trip(), local(2026, 12, 12))).toBe(8);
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
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/model/rules.test.ts`
Expected: FAIL, cannot resolve `./rules`.

- [ ] **Step 4: Create `src/model/rules.ts`**

```ts
import type { LatLng, Place, Trip } from './types';

const DAY_MS = 86_400_000;

const isoToDay = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

const tsToLocalDay = (ts: number) => {
  const d = new Date(ts);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
};

export const tripDayCount = (trip: Trip) =>
  Math.max(1, Math.round((isoToDay(trip.endDate) - isoToDay(trip.startDate)) / DAY_MS) + 1);

export const dayNumber = (trip: Trip, ts: number) =>
  Math.round((tsToLocalDay(ts) - isoToDay(trip.startDate)) / DAY_MS) + 1;

export const currentDay = (trip: Trip, now = Date.now()) =>
  Math.min(tripDayCount(trip), Math.max(1, dayNumber(trip, now)));

export const reachedInOrder = (places: Place[]) =>
  places.filter((p) => p.reachedAt != null).sort((a, b) => a.reachedAt! - b.reachedAt!);

export const tokenPosition = (trip: Trip): LatLng => {
  const reached = reachedInOrder(trip.places);
  const last = reached[reached.length - 1] ?? trip.home;
  return { lat: last.lat, lng: last.lng };
};

export const trailPoints = (trip: Trip): LatLng[] =>
  [trip.home, ...reachedInOrder(trip.places)].map(({ lat, lng }) => ({ lat, lng }));

export const sortPlaces = (places: Place[]) => [
  ...places.filter((p) => p.reachedAt == null).sort((a, b) => a.createdAt - b.createdAt),
  ...places.filter((p) => p.reachedAt != null).sort((a, b) => b.reachedAt! - a.reachedAt!),
];

export const mapsUrl = (place: Pick<Place, 'name' | 'address'>) =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${place.name}, ${place.address}`);
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/model/rules.test.ts`
Expected: 8 passed.

- [ ] **Step 6: Commit**

```bash
git add src/model
git commit -m "Add trip data types and rules"
```

---

### Task 3: On-device storage

**Files:**
- Create: `src/store/db.ts`
- Test: `src/store/db.test.ts`

**Interfaces:**
- Produces: `loadTrip(): Promise<Trip | null>`, `saveTrip(trip): Promise<void>`, `putPhoto(blob, id?): Promise<string>`, `getPhoto(id): Promise<Blob | undefined>`, `deletePhotos(ids): Promise<void>`, `clearAll(): Promise<void>`.

Photos are stored as `{ type, data: ArrayBuffer }`, because structured cloning of `Blob` is not reliable in every test environment; an `ArrayBuffer` round-trips everywhere.

- [ ] **Step 1: Write the failing test `src/store/db.test.ts`**

```ts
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
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/store/db.test.ts`
Expected: FAIL, cannot resolve `./db`.

- [ ] **Step 3: Create `src/store/db.ts`**

```ts
import { clear, delMany, get, set } from 'idb-keyval';
import type { Trip } from '../model/types';

const TRIP_KEY = 'trip';
const photoKey = (id: string) => `photo:${id}`;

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
```

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run src/store/db.test.ts`
Expected: 4 passed.

- [ ] **Step 5: Commit**

```bash
git add src/store/db.ts src/store/db.test.ts
git commit -m "Add IndexedDB storage for trip and photos"
```

---

### Task 4: Photo resizing and storage check

**Files:**
- Create: `src/photos/resize.ts`, `src/platform/storage.ts`
- Test: `src/photos/resize.test.ts`, `src/platform/storage.test.ts`

**Interfaces:**
- Produces: `fitWithin(w, h, max)`, `resizeImage(file, maxEdge, quality?)`, `PHOTO_MAX`, `AVATAR_MAX`, `RECAP_MAX`; `isStorageNearlyFull(): Promise<boolean>`.

jsdom has no canvas, so only the size maths is unit tested. `resizeImage` is checked in the phone walkthrough (Task 11).

- [ ] **Step 1: Write the failing tests**

`src/photos/resize.test.ts`:
```ts
import { fitWithin } from './resize';

test('shrinks the long edge to the max and keeps the ratio', () => {
  expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
  expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
});

test('never enlarges a small image', () => {
  expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
});
```

`src/platform/storage.test.ts`:
```ts
import { isStorageNearlyFull } from './storage';

const stubEstimate = (usage: number, quota: number) =>
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({ usage, quota }) } });

afterEach(() => vi.unstubAllGlobals());

test('false below 90% of quota', async () => {
  stubEstimate(80, 100);
  expect(await isStorageNearlyFull()).toBe(false);
});

test('true above 90% of quota', async () => {
  stubEstimate(95, 100);
  expect(await isStorageNearlyFull()).toBe(true);
});

test('false when the browser cannot tell', async () => {
  vi.stubGlobal('navigator', {});
  expect(await isStorageNearlyFull()).toBe(false);
});
```

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run src/photos src/platform/storage.test.ts`
Expected: FAIL, modules not found.

- [ ] **Step 3: Create `src/photos/resize.ts`**

```ts
export const PHOTO_MAX = 1600;
export const AVATAR_MAX = 256;
export const RECAP_MAX = 1000;

export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export async function resizeImage(file: Blob, maxEdge: number, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not save this photo'))), 'image/jpeg', quality),
  );
}
```

- [ ] **Step 4: Create `src/platform/storage.ts`**

```ts
export async function isStorageNearlyFull() {
  const estimate = await navigator.storage?.estimate?.();
  if (!estimate?.quota) return false;
  return (estimate.usage ?? 0) / estimate.quota > 0.9;
}
```

- [ ] **Step 5: Run to verify they pass**

Run: `npx vitest run src/photos src/platform/storage.test.ts`
Expected: 5 passed.

- [ ] **Step 6: Commit**

```bash
git add src/photos src/platform
git commit -m "Add photo resizing and storage check"
```

---

### Task 5: Trip store (`TripProvider`, `useTrip`, `usePhotoUrl`)

**Files:**
- Create: `src/store/useTrip.ts`, `src/store/usePhotoUrl.ts`
- Modify: `src/main.tsx`
- Test: `src/store/useTrip.test.tsx`

**Interfaces:**
- Consumes: `db.ts` (Task 3), `resizeImage`, `PHOTO_MAX`, `AVATAR_MAX` (Task 4), `isStorageNearlyFull` (Task 4), types (Task 2).
- Produces:
  - `TripProvider({ children, now? }: { children: ReactNode; now?: () => number })`
  - `useTrip(): TripApi` where `TripApi = { trip: Trip | null; ready: boolean; storageWarning: boolean; createTrip(input: NewTripInput): Promise<Trip>; updateTrip(patch: Partial<Omit<Trip, 'id' | 'places'>>): Promise<void>; addPlace(input: NewPlaceInput): Promise<Place>; updatePlace(id: string, patch: Partial<Omit<Place, 'id'>>): Promise<void>; deletePlace(id: string): Promise<void>; toggleReached(id: string): Promise<void>; setMemory(id: string, text: string): Promise<void>; addPhotos(placeId: string, files: File[]): Promise<void>; setAvatar(playerId: string, file: File): Promise<void> }`
  - `usePhotoUrl(photoId?: string): string | undefined`

`useTrip.ts` stays a `.ts` file (the contract path) by using `createElement` instead of JSX.

- [ ] **Step 1: Write the failing tests `src/store/useTrip.test.tsx`**

```tsx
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
  expect(result.current.trip?.players.map((p) => p.color)).toEqual(['#FF6B35', '#1A659E']);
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

test('setAvatar replaces the old avatar photo', async () => {
  const { result } = await setup();
  const playerId = result.current.trip!.players[0].id;
  await act(() => result.current.setAvatar(playerId, new File(['1'], 'me.jpg')));
  const first = result.current.trip!.players[0].avatarPhotoId!;
  await act(() => result.current.setAvatar(playerId, new File(['2'], 'me2.jpg')));
  expect(result.current.trip!.players[0].avatarPhotoId).not.toBe(first);
  expect(photos.has(first)).toBe(false);
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/store/useTrip.test.tsx`
Expected: FAIL, cannot resolve `./useTrip`.

- [ ] **Step 3: Create `src/store/useTrip.ts`**

```ts
import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MEMORY_MAX, PLAYER_COLORS, type NewPlaceInput, type NewTripInput, type Place, type Trip } from '../model/types';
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
  deletePlace(id: string): Promise<void>;
  toggleReached(id: string): Promise<void>;
  setMemory(id: string, text: string): Promise<void>;
  addPhotos(placeId: string, files: File[]): Promise<void>;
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
      updatePlace: (id: string, patch: Partial<Omit<Place, 'id'>>) => patchPlace(id, (p) => ({ ...p, ...patch })),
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
        // Saved one by one; the trip only points at photos once all of them are stored.
        for (const file of files) ids.push(await putPhoto(await resizeImage(file, PHOTO_MAX)));
        await patchPlace(placeId, (p) => ({ ...p, photoIds: [...p.photoIds, ...ids] }));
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
```

- [ ] **Step 4: Create `src/store/usePhotoUrl.ts`**

```ts
import { useEffect, useState } from 'react';
import { getPhoto } from './db';

export function usePhotoUrl(photoId?: string) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    setUrl(undefined);
    if (!photoId) return;
    let live = true;
    let objectUrl: string | undefined;
    getPhoto(photoId).then((blob) => {
      if (!blob || !live) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      live = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);
  return url;
}
```

- [ ] **Step 5: Wrap the app in `src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { TripProvider } from './store/useTrip';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TripProvider>
      <App />
    </TripProvider>
  </StrictMode>,
);
```

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: all tests pass (6 new in `useTrip.test.tsx`).

- [ ] **Step 7: Commit**

```bash
git add src/store src/main.tsx
git commit -m "Add trip store with persistence and photos"
```

---

### Task 6: Address lookup

**Files:**
- Create: `src/geo/geocode.ts`
- Test: `src/geo/geocode.test.ts`

**Interfaces:**
- Produces: `geocode(address: string, near: string, fetchFn?: typeof fetch): Promise<LatLng | null>`; `resetGeocodeThrottle()` (tests only).

- [ ] **Step 1: Write the failing test `src/geo/geocode.test.ts`**

```ts
import { geocode, resetGeocodeThrottle } from './geocode';

const ok = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }));

beforeEach(() => resetGeocodeThrottle());

test('adds the destination when the address lacks it and returns coordinates', async () => {
  const fetchFn = ok([{ lat: '52.5163', lon: '13.3777' }]);
  expect(await geocode('Pariser Platz', 'Berlin', fetchFn)).toEqual({ lat: 52.5163, lng: 13.3777 });
  const url = new URL(fetchFn.mock.calls[0][0] as string);
  expect(url.searchParams.get('q')).toBe('Pariser Platz, Berlin');
  expect(url.searchParams.get('limit')).toBe('1');
});

test('does not repeat the destination', async () => {
  const fetchFn = ok([{ lat: '1', lon: '2' }]);
  await geocode('Pariser Platz, 10117 Berlin', 'Berlin', fetchFn);
  expect(new URL(fetchFn.mock.calls[0][0] as string).searchParams.get('q')).toBe('Pariser Platz, 10117 Berlin');
});

test('null when nothing is found', async () => {
  expect(await geocode('Nowhere', 'Berlin', ok([]))).toBeNull();
});

test('null when offline', async () => {
  const fetchFn = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
  expect(await geocode('Pariser Platz', 'Berlin', fetchFn)).toBeNull();
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/geo`
Expected: FAIL, module not found.

- [ ] **Step 3: Create `src/geo/geocode.ts`**

```ts
import type { LatLng } from '../model/types';

let lastCall = 0;
export const resetGeocodeThrottle = () => { lastCall = 0; };

export async function geocode(address: string, near: string, fetchFn: typeof fetch = fetch): Promise<LatLng | null> {
  const wait = lastCall + 1000 - Date.now(); // Nominatim allows 1 request per second
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  const q = address.toLowerCase().includes(near.toLowerCase()) ? address : `${address}, ${near}`;
  const params = new URLSearchParams({ q, format: 'jsonv2', limit: '1' });
  try {
    const res = await fetchFn(`https://nominatim.openstreetmap.org/search?${params}`, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) return null;
    const [hit] = (await res.json()) as { lat: string; lon: string }[];
    return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
  } catch {
    return null;
  }
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run src/geo`
Expected: 4 passed.

- [ ] **Step 5: Commit**

```bash
git add src/geo
git commit -m "Add address lookup via Nominatim"
```

---

### Task 7: Backup export and import

**Files:**
- Create: `src/platform/base64.ts`, `src/platform/share.ts`, `src/backup/backup.ts`
- Test: `src/backup/backup.test.ts`

**Interfaces:**
- Consumes: `db.ts` (Task 3).
- Produces: `blobToBase64(blob)`, `base64ToBlob(b64, type)`, `blobToDataUrl(blob)`; `shareOrDownload(file)`; `BACKUP_VERSION`, `makeBackup(trip)`, `parseBackup(text)`, `exportBackup(trip)`, `importBackup(file): Promise<Trip>`.

- [ ] **Step 1: Write the failing test `src/backup/backup.test.ts`**

```ts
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
  expect(() => parseBackup('{"hello":1}')).toThrow('Not a TripUs backup');
  expect(() => parseBackup('not json')).toThrow('Not a TripUs backup');
  await expect(importBackup(new File(['{"version":99}'], 'b.json'))).rejects.toThrow('Not a TripUs backup');
  expect((await loadTrip())?.id).toBe('t');
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/backup`
Expected: FAIL, module not found.

- [ ] **Step 3: Create `src/platform/base64.ts`**

```ts
export async function blobToBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function base64ToBlob(b64: string, type: string) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

export const blobToDataUrl = async (blob: Blob) => `data:${blob.type || 'image/jpeg'};base64,${await blobToBase64(blob)}`;
```

- [ ] **Step 4: Create `src/platform/share.ts`**

```ts
export async function shareOrDownload(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
```

- [ ] **Step 5: Create `src/backup/backup.ts`**

```ts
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
    throw new Error('Not a TripUs backup');
  }
  const ok = data?.version === BACKUP_VERSION && Array.isArray(data.trip?.places) && Array.isArray(data.trip?.players)
    && typeof data.photos === 'object' && data.photos !== null;
  if (!ok) throw new Error('Not a TripUs backup');
  return data as Backup;
}

export async function exportBackup(trip: Trip) {
  const date = new Date().toISOString().slice(0, 10);
  const name = `tripus-${trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${date}.json`;
  await shareOrDownload(new File([JSON.stringify(await makeBackup(trip))], name, { type: 'application/json' }));
}

export async function importBackup(file: File): Promise<Trip> {
  const backup = parseBackup(await file.text()); // throws before anything is touched
  await clearAll();
  for (const [id, photo] of Object.entries(backup.photos)) await putPhoto(base64ToBlob(photo.data, photo.type), id);
  await saveTrip(backup.trip);
  return backup.trip;
}
```

- [ ] **Step 6: Run to verify it passes**

Run: `npx vitest run src/backup`
Expected: 2 passed.

- [ ] **Step 7: Commit**

```bash
git add src/platform src/backup
git commit -m "Add backup export and import"
```

---

### Task 8: Recap file

**Files:**
- Create: `src/recap/buildRecap.ts`
- Test: `src/recap/buildRecap.test.ts`

**Interfaces:**
- Consumes: rules (Task 2), `getPhoto` (Task 3), `resizeImage`, `RECAP_MAX` (Task 4), `blobToDataUrl`, `shareOrDownload` (Task 7).
- Produces: `projectTrail(points, w?, h?, pad?)`, `buildRecapHtml(trip, images: Record<string, string>)`, `shareRecap(trip): Promise<void>`.

- [ ] **Step 1: Write the failing test `src/recap/buildRecap.test.ts`**

```ts
import { buildRecapHtml, projectTrail } from './buildRecap';
import type { Place, Trip } from '../model/types';

const at = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();
const place = (over: Partial<Place>): Place => ({
  id: 'x', category: 'visit', name: 'Place', note: '', address: 'Addr', lat: 52.5, lng: 13.4,
  createdAt: 0, memory: '', photoIds: [], ...over,
});

const trip: Trip = {
  id: 't', destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
  home: { address: 'Torstraße 1', lat: 52.53, lng: 13.40 },
  players: [{ id: 'p', name: 'Alex', color: '#FF6B35', avatarPhotoId: 'av' }],
  places: [
    place({ id: 'a', name: 'Brandenburger Tor', lat: 52.516, lng: 13.377, reachedAt: at(5), photoIds: ['ph1', 'ph2'], memory: 'Sunset <script>alert(1)</script>' }),
    place({ id: 'b', name: 'Curry 36', category: 'eat', lat: 52.49, lng: 13.388, reachedAt: at(6) }),
    place({ id: 'c', name: 'Not Yet Visited' }),
  ],
};

const images = { ph1: 'data:image/jpeg;base64,AAA', ph2: 'data:image/jpeg;base64,BBB', av: 'data:image/jpeg;base64,CCC' };

test('groups reached places by day and leaves out unreached ones', () => {
  const html = buildRecapHtml(trip, images);
  expect(html).toContain('Day 1');
  expect(html).toContain('Day 2');
  expect(html.indexOf('Brandenburger Tor')).toBeLessThan(html.indexOf('Curry 36'));
  expect(html).not.toContain('Not Yet Visited');
});

test('escapes user text', () => {
  const html = buildRecapHtml(trip, images);
  expect(html).toContain('Sunset &lt;script&gt;');
  expect(html).not.toContain('<script>alert');
});

test('inlines photos and avatars', () => {
  const html = buildRecapHtml(trip, images);
  expect(html).toContain('data:image/jpeg;base64,AAA');
  expect(html).toContain('data:image/jpeg;base64,CCC');
});

test('draws the trail from Home through each stop', () => {
  const html = buildRecapHtml(trip, images);
  const points = html.match(/<polyline points="([^"]+)"/)![1].trim().split(' ');
  expect(points).toHaveLength(3);
});

test('projectTrail fits points inside the box', () => {
  const pts = projectTrail([{ lat: 0, lng: 0 }, { lat: 1, lng: 2 }], 600, 360, 30);
  for (const p of pts) {
    expect(p.x).toBeGreaterThanOrEqual(30);
    expect(p.x).toBeLessThanOrEqual(570);
    expect(p.y).toBeGreaterThanOrEqual(30);
    expect(p.y).toBeLessThanOrEqual(330);
  }
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/recap`
Expected: FAIL, module not found.

- [ ] **Step 3: Create `src/recap/buildRecap.ts`**

```ts
import type { LatLng, Trip } from '../model/types';
import { dayNumber, reachedInOrder, trailPoints } from '../model/rules';
import { getPhoto } from '../store/db';
import { RECAP_MAX, resizeImage } from '../photos/resize';
import { blobToDataUrl } from '../platform/base64';
import { shareOrDownload } from '../platform/share';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// shortcut: plain lat/lng scaling, no map projection; fine at city scale, upgrade if trips span countries
export function projectTrail(points: LatLng[], w = 600, h = 360, pad = 30) {
  if (!points.length) return [];
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const k = Math.min((w - 2 * pad) / (maxLng - minLng || 1), (h - 2 * pad) / (maxLat - minLat || 1));
  return points.map((p) => ({ x: pad + (p.lng - minLng) * k, y: h - pad - (p.lat - minLat) * k }));
}

const dateLabel = (trip: Trip, day: number) => {
  const [y, m, d] = trip.startDate.split('-').map(Number);
  return new Date(y, m - 1, d + day - 1).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export function buildRecapHtml(trip: Trip, images: Record<string, string>) {
  const reached = reachedInOrder(trip.places);
  const pts = projectTrail(trailPoints(trip));
  const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dots = pts.map((p, i) =>
    `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="#fff" stroke="${i ? '#FF6B35' : '#0D2B45'}" stroke-width="4"/>` +
    `<text x="${p.x.toFixed(1)}" y="${(p.y + 5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" fill="#0D2B45">${i || 'H'}</text>`).join('');

  const byDay = new Map<number, typeof reached>();
  reached.forEach((p) => {
    const d = dayNumber(trip, p.reachedAt!);
    byDay.set(d, [...(byDay.get(d) ?? []), p]);
  });

  const players = trip.players.map((p) => {
    const img = p.avatarPhotoId && images[p.avatarPhotoId];
    const face = img ? `<img src="${img}" alt="">` : esc(p.name.charAt(0).toUpperCase());
    return `<figure class="player"><span class="avatar" style="box-shadow:0 0 0 3px ${p.color}">${face}</span><figcaption>${esc(p.name)}</figcaption></figure>`;
  }).join('');

  let stop = 0;
  const days = [...byDay.entries()].map(([day, places]) => `
    <section><h2>Day ${day} <small>· ${esc(dateLabel(trip, day))}</small></h2>
    ${places.map((p) => `
      <article><h3><span class="num">${++stop}</span>${esc(p.name)}</h3>
      ${p.memory.trim() ? `<blockquote>${esc(p.memory)}</blockquote>` : ''}
      <div class="photos">${p.photoIds.filter((id) => images[id]).map((id) => `<img src="${images[id]}" alt="Photo at ${esc(p.name)}">`).join('')}</div>
      </article>`).join('')}
    </section>`).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TripUs ${esc(trip.destination)}</title>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Nunito:wght@400;700&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#FAFAEE;color:#0D2B45;font-family:Nunito,system-ui,sans-serif}
main{max-width:640px;margin:0 auto;padding:32px 16px 48px}
h1,h2,h3{font-family:Fredoka,system-ui,sans-serif;margin:0}
h1{font-size:34px;color:#004E89}.sub{color:#4A5D70;margin:4px 0 20px}
.players{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:20px}.player{margin:0;text-align:center;font-weight:700;font-size:13px}
.avatar{width:48px;height:48px;border-radius:50%;border:3px solid #fff;background:#F7C59F;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:Fredoka;font-size:20px;margin:0 auto 6px}
.avatar img{width:100%;height:100%;object-fit:cover}
svg{width:100%;height:auto;background:#EFEFD0;border-radius:24px;margin-bottom:24px}
section{margin-bottom:24px}h2{font-size:22px;margin-bottom:10px}h2 small{font-size:14px;color:#4A5D70}
article{background:#fff;border-radius:16px;box-shadow:0 3px 0 #E6E1C4;padding:14px;margin-bottom:12px}
h3{font-size:18px;display:flex;align-items:center;gap:10px}
.num{width:28px;height:28px;border-radius:50%;background:#F7C59F;display:inline-flex;align-items:center;justify-content:center;font-size:14px}
blockquote{margin:10px 0 0 38px;font-style:italic}
.photos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}
.photos img{width:100%;aspect-ratio:1;object-fit:cover;border:5px solid #fff;box-shadow:0 2px 8px rgba(13,43,69,.2)}
</style></head><body><main>
<h1>TripUs ${esc(trip.destination)}</h1>
<p class="sub">${reached.length} stops</p>
<div class="players">${players}</div>
<svg viewBox="0 0 600 360" role="img" aria-label="Trail map of the trip"><polyline points="${polyline}" fill="none" stroke="#FF6B35" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.5 12"/>${dots}</svg>
${days || '<p>No stops yet.</p>'}
</main></body></html>`;
}

export async function shareRecap(trip: Trip) {
  const ids = [
    ...reachedInOrder(trip.places).flatMap((p) => p.photoIds),
    ...trip.players.flatMap((p) => (p.avatarPhotoId ? [p.avatarPhotoId] : [])),
  ];
  const images: Record<string, string> = {};
  for (const id of ids) {
    const blob = await getPhoto(id);
    if (blob) images[id] = await blobToDataUrl(await resizeImage(blob, RECAP_MAX));
  }
  const name = `${trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-tripus-recap.html`;
  await shareOrDownload(new File([buildRecapHtml(trip, images)], name, { type: 'text/html' }));
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run src/recap`
Expected: 5 passed.

- [ ] **Step 5: Commit**

```bash
git add src/recap
git commit -m "Add recap file builder"
```

---

### Task 9: Installable app shell

**Files:**
- Create: `src/platform/install.ts`, `public/icon.svg` (copied from `docs/brand/icon.svg`)
- Modify: `vite.config.ts`, `index.html`, `package.json` (script)
- Test: `src/platform/install.test.ts`

**Interfaces:**
- Produces: `isStandalone()`, `isIos()`, `shouldShowInstallBanner(dismissed: boolean)`; a service worker that caches the app shell and viewed OpenFreeMap tiles.

- [ ] **Step 1: Write the failing test `src/platform/install.test.ts`**

```ts
import { shouldShowInstallBanner } from './install';

const stub = (ua: string, standalone: boolean) => {
  vi.stubGlobal('navigator', { userAgent: ua, standalone, maxTouchPoints: 5 });
  vi.stubGlobal('matchMedia', () => ({ matches: standalone }));
};
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';

afterEach(() => vi.unstubAllGlobals());

test('shown on iPhone Safari before install', () => {
  stub(IPHONE, false);
  expect(shouldShowInstallBanner(false)).toBe(true);
});

test('hidden once installed or dismissed', () => {
  stub(IPHONE, true);
  expect(shouldShowInstallBanner(false)).toBe(false);
  stub(IPHONE, false);
  expect(shouldShowInstallBanner(true)).toBe(false);
});

test('hidden on desktop', () => {
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0)', maxTouchPoints: 0 });
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  expect(shouldShowInstallBanner(false)).toBe(false);
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/platform/install.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Create `src/platform/install.ts`**

```ts
export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

// iPadOS reports as Mac, so touch points tell them apart.
export const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export const shouldShowInstallBanner = (dismissed: boolean) => isIos() && !isStandalone() && !dismissed;
```

- [ ] **Step 4: Run to verify it passes**

Run: `npx vitest run src/platform/install.test.ts`
Expected: 3 passed.

- [ ] **Step 5: Copy the brand icon**

```bash
cp docs/brand/icon.svg public/icon.svg
```
The icon is "Snappy the camera" on Orange, full-bleed and maskable-safe (see `docs/brand/README.md`).

- [ ] **Step 6: Generate PNG icons**

```bash
npm install -D @vite-pwa/assets-generator
npx pwa-assets-generator --preset minimal-2023 public/icon.svg
```
Expected: `public/pwa-64x64.png`, `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`, `favicon.ico`.

- [ ] **Step 7: Add the PWA plugin to `vite.config.ts`**

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'TripUs',
        short_name: 'TripUs',
        theme_color: '#FF6B35',
        background_color: '#FAFAEE',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/tiles\.openfreemap\.org\//,
            handler: 'CacheFirst',
            options: { cacheName: 'map-tiles', expiration: { maxEntries: 3000, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 30 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
});
```

- [ ] **Step 8: Add iOS tags to `index.html` `<head>`**

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#FF6B35" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="TripUs" />
<link rel="apple-touch-icon" href="apple-touch-icon-180x180.png" />
<link rel="icon" href="favicon.ico" />
<title>TripUs</title>
```
(Replace the template's existing viewport, icon and title lines.)

- [ ] **Step 9: Build and check the service worker exists**

Run: `npm run build && ls dist/sw.js dist/manifest.webmanifest`
Expected: both files listed.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "Make the app installable with offline cache"
```

---

### Task 10: Hosting on GitHub Pages

**Files:**
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Produces: a deploy on every push to `main`. Pushing, and creating the GitHub repository, are the user's call: ask before doing either.

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

```yaml
name: Deploy
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Commit**

```bash
git add .github
git commit -m "Add GitHub Pages deploy workflow"
```

- [ ] **Step 3: Ask the user before publishing**

Ask: create a personal GitHub repo and push (`gh repo create trip-quest --public --source . --push`, then enable Pages with source "GitHub Actions"), or drag `dist/` onto Netlify Drop instead. Do neither without a yes.

---

### Task 11: Integration and phone walkthrough

**Files:**
- Modify: whatever the UI plan's final task leaves in `src/App.tsx` (only to fix wiring)

**Interfaces:**
- Consumes: every task in both plans.

- [ ] **Step 1: Full test run and build**

Run: `npm test && npm run build`
Expected: all tests pass; build succeeds.

- [ ] **Step 2: Check the wiring against the contract**

Run: `grep -rn "TripProvider" src/main.tsx && grep -rln "shareRecap\|exportBackup\|importBackup" src/screens`
Expected: `TripProvider` wraps `<App/>`; the Recap screen calls all three.

- [ ] **Step 3: Run on the phone over the local network**

Run: `npx vite --host`, open the printed network URL on the iPhone (same Wi-Fi).
Note: camera, IndexedDB persistence and the service worker need HTTPS outside localhost, so the full install check happens on the deployed URL (Task 10).

- [ ] **Step 4: Walkthrough on the deployed URL in iPhone Safari (about 10 minutes)**

1. Add to Home Screen, open from the icon.
2. Create a trip: Berlin, 5–10 Dec, a real hotel address, 2 players with selfies.
3. Add one Visit and one Eat place by address; check both pins land in the right spot, and drag one.
4. Tick the Visit place: the token moves and the place card opens.
5. Add 3 photos from the camera roll and a memory note.
6. Untick, re-tick: the token steps back, then forward.
7. Turn on Airplane Mode, close and reopen the app: the trip, photos and map area are still there.
8. Share the recap to yourself and open it: days, notes and photos show.
9. Export a backup, delete the app's data (long-press icon → remove), reinstall, import the backup: everything returns.

- [ ] **Step 5: Commit any wiring fixes**

```bash
git add -A
git commit -m "Wire screens to store and fix walkthrough issues"
```
