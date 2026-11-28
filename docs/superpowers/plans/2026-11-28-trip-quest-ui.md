# TripUs UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build every TripUs screen, shared component and the storybook map on top of the master plan's model, store, geocoding, recap and backup modules.

**Architecture:** `App.tsx` calls `useTrip()` once and switches screens with one `useState` (no router: five screens, no deep links, one device). The Main screen (map + pull-up sheet) stays mounted while a trip exists; Place card, Add place, Recap and Trip settings open as full-screen overlays above it, so the MapLibre map is never rebuilt and the group token animates even when a place is ticked from its card. Screens get the store as a `store` prop, so tests pass a fake store and never touch IndexedDB.

**Tech Stack:** React 18 + TypeScript + Vite, Tailwind CSS v4 (`@theme` in `src/index.css`), MapLibre GL + OpenFreeMap vector tiles, `@fontsource` (Gochi Hand wordmark, Fredoka, Nunito; dev dependency, bundled into `dist/` at build so the shell works offline and the runtime-dependency limit holds), Vitest + Testing Library (jsdom, `globals: true`).

**Spec:** `docs/superpowers/specs/2026-11-28-trip-quest-design.md`. Visual reference (exact copy, sizes, colours): `docs/prototype/trip-quest-prototype.dc.html`. Contract: the "Contract" table in `docs/superpowers/plans/2026-11-28-trip-quest-master.md`.

**Runs after:** master Task 5 (scaffold, types, rules, storage, photos, store, `TripProvider` already wrapping `<App/>` in `src/main.tsx`). Tasks 8, 11 and 12 also import `geocode`, `backup` and `buildRecap`; their tests mock those modules, so they can run before master Tasks 6–8 land. Task 4 imports `src/platform/install.ts` (master Task 9) and mocks it in its test. Screen tests import the real `src/model/rules.ts`.

## Contract requests (for the master plan)

1. **`createTrip` resolves to the created `Trip`** (`Promise<Trip>`; in master Task 5 `createTrip`, build the trip into a `const`, `await commit(trip)`, `return trip`). Setup needs the store-made player ids to call `setAvatar(players[i].id, file)` straight after creating the trip; the `trip` it can see is still `null` until the next render, and Setup unmounts on that render.
2. **Precache the fonts:** master Task 9's `vite-plugin-pwa` config must set `workbox.globPatterns: ['**/*.{js,css,html,svg,woff2}']`. The default pattern skips `.woff2`, so Fredoka and Nunito would be missing offline.

## Spec decisions this plan takes (prototype vs spec)

- Header day: computed from today's date, clamped to the trip (spec rule). The prototype's ◀ ▶ day stepper was a demo aid and is dropped, because `toggleReached(id)` stamps the real time.
- Copy follows the prototype where it differs from the spec: "Share recap" (not "Create recap"), tab and pin icons are SVG (not emoji), reached row reads "Day 2 · 4 photos".
- "Import backup" is added to Recap (spec) although the prototype omits it.
- Address not found → the pin drops on the Home base (the map's centre) with the spec message. Empty address → look up the place name instead.
- Polaroid tilt alternates −3° / +3° (spec says ±3–4°; prototype used −3° / 2.5°).
- Added "Remove place" on the place card (not in spec or prototype): without it a wrong place can never be fixed. Drop Task 10 Step 5's button if unwanted.

## Global Constraints

- Palette: Orange `#FF6B35` (shadow `#C94A1C`), Peach `#F7C59F` (shadow `#E0A57A`), Cream `#EFEFD0`, Navy `#004E89`, Blue `#1A659E` (shadow `#004E89`), Ink `#0D2B45`, background `#FAFAEE`, secondary text `#4A5D70`, borders/card shadow `#E6E1C4`, parks `#E3E6BE`, water `#BFD7EA`, Eat pin icon `#E8541E`.
- Primary buttons: Orange with Ink text (never white on Orange, 2.8:1 fails).
- Player ring colours cycle Orange, Blue, Navy, Peach.
- Fonts: Fredoka 500/600 for headings and buttons, Nunito 400/700 for body, Gochi Hand only for the "TripUs" wordmark (see `docs/brand/README.md`).
- Pill buttons with a 4px solid drop shadow; white list cards, radius 16px, 3px bottom shadow; round avatars with a 3px ring in the player's colour; group token is a pill of overlapping avatars; photos are white-bordered polaroids.
- Map: land Cream, roads white, water `#BFD7EA`, parks `#E3E6BE`; pins greyed until reached; trail is a dotted Orange line through reached places in reached order, starting at Home.
- All text and icon colours pass WCAG AA; every tap target is at least 44×44 px except the sheet handle (32 px, WCAG 2.2 AA minimum is 24 px).
- List order: unreached by `createdAt` ascending, then reached by `reachedAt` descending (use `sortPlaces`, never re-sort in UI).
- Memory note: at most `MEMORY_MAX` (200) characters, shown only once the place is reached.
- Never redefine contract types or functions; import them from `src/model/*`, `src/store/*`, `src/geo/*`, `src/recap/*`, `src/backup/*`, `src/platform/install.ts`. Never add a second `TripProvider`.
- Runtime dependencies stay `react`, `react-dom`, `idb-keyval`, `maplibre-gl`; the UI adds dev dependencies only.
- Commit messages are plain, one line, with no co-author trailer.

## File map

| File | Responsibility |
|---|---|
| `src/index.css` | Tailwind import, `@theme` tokens, fonts, base styles |
| `src/ui/theme.ts` | Hex constants for JS (map style, pins) |
| `src/ui/icons.tsx` | SVG icons copied from the prototype |
| `src/ui/Button.tsx` | `Button` (primary / maps / secondary, `href` → link), `IconButton` |
| `src/ui/Avatar.tsx` | Player photo or initial with coloured ring |
| `src/ui/GroupToken.tsx` | Pill of overlapping avatars with pointer |
| `src/ui/Polaroid.tsx` | Tilted photo frame |
| `src/ui/Sheet.tsx` | Pull-up sheet: peek / half / full |
| `src/ui/Toast.tsx` | Auto-dismissing status message |
| `src/ui/Page.tsx` | Full-screen overlay page container |
| `src/ui/InstallHint.tsx` | "Add to Home Screen" reminder, dismissible |
| `src/map/style.ts` | Storybook MapLibre style JSON on OpenFreeMap |
| `src/map/geometry.ts` | Trail GeoJSON, bounds, easing, marker animation |
| `src/map/Pin.tsx` | Place pin and Home pin |
| `src/map/TripMap.tsx` | Map with pins, trail, animated group token |
| `src/map/PinPicker.tsx` | Small map with a draggable pin |
| `src/screens/types.ts` | `Store`, `Toast` prop types |
| `src/screens/dates.ts` | `dateOfDay`, `shortDate` |
| `src/screens/recapDays.ts` | Reached places grouped by day with stop numbers |
| `src/screens/Setup.tsx` | New trip and trip settings |
| `src/screens/Main.tsx` | Header, map, sheet with Visit/Eat tabs and list |
| `src/screens/PlaceCard.tsx` | Place details, reached status, photos, memory |
| `src/screens/AddPlace.tsx` | Add form, then pin check |
| `src/screens/Recap.tsx` | In-app recap, share/export/import buttons |
| `src/App.tsx` | Screen state, toggle flow, toast |
| `src/test/fixtures.ts` | `makeTrip`, `makePlace`, `at` |
| `src/test/fakeStore.ts` | Fake `useTrip()` result with `vi.fn()` actions |
| `src/test/maplibreMock.ts` | Fake `Map` / `Marker` for jsdom |

---

### Task 1: Theme, fonts, icons, test helpers

**Files:**
- Modify: `src/index.css` (master Task 1 created it with only `@import "tailwindcss";`)
- Create: `src/ui/theme.ts`, `src/ui/icons.tsx`, `src/screens/types.ts`, `src/test/fixtures.ts`, `src/test/fakeStore.ts`
- Test: `src/test/fixtures.test.ts`

**Interfaces:**
- Consumes: `Trip`, `Place`, `NewTripInput`, `PLAYER_COLORS` from `src/model/types.ts`; `TripApi` from `src/store/useTrip.ts`.
- Produces: Tailwind tokens `bg-orange text-ink bg-peach bg-cream text-navy bg-blue bg-paper text-muted border-line bg-park bg-water text-eat bg-handle`, shadows `shadow-card shadow-pop-line shadow-pop-orange shadow-pop-blue shadow-pop-peach shadow-sheet shadow-photo shadow-toast`, fonts `font-hand font-display font-body`; `C` hex map; icons `VisitIcon EatIcon ChevronLeftIcon ChevronRightIcon CameraIcon CloseIcon HomeIcon SlidersIcon BookIcon ExternalIcon LocationIcon CheckIcon ShareIcon` (each `(props: SVGProps<SVGSVGElement>) => JSX.Element`); `type Store = TripApi`, `type Toast = (message: string) => void`; `makeTrip(over?)`, `makePlace(p)`, `at(date, time?)`, `fakeStore(trip, over?)` (its `createTrip` resolves to a `Trip` with players `p1`, `p2`, …).

- [ ] **Step 1: Install the fonts** (master Task 1 already installed `maplibre-gl` and the test libraries)

Run: `npm i -D @fontsource/gochi-hand @fontsource/fredoka @fontsource/nunito`
Expected: exit 0. Dev dependencies on purpose: the CSS is bundled into `dist/` at build time, so no runtime dependency is added.

- [ ] **Step 2: Replace `src/index.css`** (font imports above the Tailwind import, `@theme` below it)

```css
@import "@fontsource/gochi-hand/400.css";
@import "@fontsource/fredoka/500.css";
@import "@fontsource/fredoka/600.css";
@import "@fontsource/nunito/400.css";
@import "@fontsource/nunito/700.css";
@import "tailwindcss";

@theme {
  --color-orange: #FF6B35;
  --color-peach: #F7C59F;
  --color-cream: #EFEFD0;
  --color-navy: #004E89;
  --color-blue: #1A659E;
  --color-ink: #0D2B45;
  --color-paper: #FAFAEE;
  --color-muted: #4A5D70;
  --color-line: #E6E1C4;
  --color-park: #E3E6BE;
  --color-water: #BFD7EA;
  --color-eat: #E8541E;
  --color-eat-ink: #A63A12;
  --color-eat-tint: #FDE3D6;
  --color-visit-tint: #DCE8F3;
  --color-handle: #DDD8BC;
  --color-check-off: #7D8896;
  --color-dash: #B9B08A;

  --shadow-card: 0 3px 0 #E6E1C4;
  --shadow-pop-line: 0 4px 0 #E6E1C4;
  --shadow-pop-orange: 0 4px 0 #C94A1C;
  --shadow-pop-blue: 0 4px 0 #004E89;
  --shadow-pop-peach: 0 3px 0 #E0A57A;
  --shadow-sheet: 0 -6px 20px rgba(13, 43, 69, 0.12);
  --shadow-photo: 0 3px 8px rgba(13, 43, 69, 0.2);
  --shadow-toast: 0 6px 16px rgba(13, 43, 69, 0.3);

  --font-hand: "Gochi Hand", cursive;
  --font-display: "Fredoka", sans-serif;
  --font-body: "Nunito", system-ui, sans-serif;
}

@layer base {
  html, body, #root { height: 100%; }
  body {
    margin: 0;
    background: var(--color-paper);
    color: var(--color-ink);
    font-family: var(--font-body);
    -webkit-tap-highlight-color: transparent;
  }
  a { color: var(--color-navy); }
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid var(--color-blue); outline-offset: 2px; }
}
```

- [ ] **Step 3: Write `src/ui/theme.ts`**

```ts
// MapLibre and inline pin styles need literal hex; keep in sync with @theme in index.css.
// Player ring colours live in PLAYER_COLORS (src/model/types.ts).
export const C = {
  orange: '#FF6B35',
  peach: '#F7C59F',
  cream: '#EFEFD0',
  navy: '#004E89',
  blue: '#1A659E',
  ink: '#0D2B45',
  park: '#E3E6BE',
  water: '#BFD7EA',
  eat: '#E8541E',
  pinIdle: '#8A94A0',
  ringIdle: '#DDD8BC',
  white: '#FFFFFF',
} as const;
```

- [ ] **Step 4: Write `src/ui/icons.tsx`** (paths copied from the prototype)

```tsx
import type { ReactNode, SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;

const icon = (body: ReactNode, strokeWidth = 2.2) =>
  function Icon(props: P) {
    return (
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        {body}
      </svg>
    );
  };

export const VisitIcon = icon(<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10l10-6 10 6z" />);
export const EatIcon = icon(<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7h3" />);
export const ChevronLeftIcon = icon(<path d="M15 5l-7 7 7 7" />, 2.4);
export const ChevronRightIcon = icon(<path d="M9 5l7 7-7 7" />, 2.4);
export const CameraIcon = icon(<><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>, 2);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const HomeIcon = icon(<path d="M3 11l9-7 9 7M5 10v10h14V10" />);
export const SlidersIcon = icon(<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>);
export const BookIcon = icon(<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7M8 11h7" />);
export const ExternalIcon = icon(<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />, 2.4);
export const LocationIcon = icon(<><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>, 2);
export const CheckIcon = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />, 3);
export const ShareIcon = icon(<path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" />, 2.4);
```

- [ ] **Step 5: Write `src/screens/types.ts`**

```ts
import type { TripApi } from '../store/useTrip';

export type Store = TripApi;
export type Toast = (message: string) => void;
```

- [ ] **Step 6: Write the failing fixtures test** `src/test/fixtures.test.ts`

```ts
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
    expect(trip.players.map(p => [p.id, p.color])).toEqual([['p1', '#FF6B35'], ['p2', '#1A659E']]);
  });
});
```

- [ ] **Step 7: Run it to see it fail**

Run: `npx vitest run src/test/fixtures.test.ts`
Expected: FAIL, cannot resolve `./fixtures`.

- [ ] **Step 8: Write `src/test/fixtures.ts`**

```ts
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
```

- [ ] **Step 9: Write `src/test/fakeStore.ts`**

```ts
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
    deletePlace: vi.fn(async () => {}),
    toggleReached: vi.fn(async () => {}),
    setMemory: vi.fn(async () => {}),
    addPhotos: vi.fn(async () => {}),
    setAvatar: vi.fn(async () => {}),
    ...over,
  } as Store;
}
```

- [ ] **Step 10: Run tests and build**

Run: `npx vitest run src/test/fixtures.test.ts && npx vite build`
Expected: 4 tests PASS; build exits 0 (Tailwind accepts the `@theme` block and font imports). Until master applies contract request 1, `tsc` flags `createTrip`'s return type; the tests still pass.

- [ ] **Step 11: Commit**

```bash
git add package.json package-lock.json src/index.css src/ui/theme.ts src/ui/icons.tsx src/screens/types.ts src/test
git commit -m "feat(ui): storybook theme, icons and test helpers"
```

---

### Task 2: Button and IconButton

**Files:**
- Create: `src/ui/Button.tsx`
- Test: `src/ui/Button.test.tsx`

**Interfaces:**
- Produces: `Button(props: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'maps' | 'secondary'; href?: string })` — with `href` it renders `<a target="_blank" rel="noopener noreferrer">`. `IconButton({ label, onClick, children })` — 44 px round white button with `aria-label={label}`.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, IconButton } from './Button';

describe('Button', () => {
  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Start the quest</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders a new-tab link when given href', () => {
    render(<Button variant="maps" href="https://example.com/x">Open in Google Maps</Button>);
    const link = screen.getByRole('link', { name: 'Open in Google Maps' });
    expect(link).toHaveAttribute('href', 'https://example.com/x');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('IconButton', () => {
  it('uses the label as accessible name', async () => {
    const onClick = vi.fn();
    render(<IconButton label="Back to map" onClick={onClick}><span /></IconButton>);
    await userEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/ui/Button.test.tsx`
Expected: FAIL, cannot resolve `./Button`.

- [ ] **Step 3: Implement `src/ui/Button.tsx`**

```tsx
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'maps' | 'secondary';

const VARIANT: Record<Variant, string> = {
  primary: 'h-14 bg-orange text-ink text-lg shadow-pop-orange',
  maps: 'h-13 bg-blue text-white text-[17px] shadow-pop-blue',
  secondary: 'h-12 border-2 border-line bg-white text-ink text-base shadow-pop-line',
};

const BASE =
  'inline-flex w-full flex-none items-center justify-center gap-2 rounded-full px-5 font-display font-semibold no-underline ' +
  'transition-transform active:translate-y-1 active:shadow-none disabled:opacity-60 disabled:active:translate-y-0';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; href?: string; children: ReactNode };

export function Button({ variant = 'primary', href, className = '', children, ...rest }: Props) {
  const cls = `${BASE} ${VARIANT[variant]} ${className}`;
  if (href) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>;
  }
  return <button type="button" className={cls} {...rest}>{children}</button>;
}

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className="flex size-11 flex-none items-center justify-center rounded-full bg-white text-ink shadow-card">
      {children}
    </button>
  );
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/ui/Button.test.tsx`
Expected: 4 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/Button.tsx src/ui/Button.test.tsx
git commit -m "feat(ui): pill Button and IconButton"
```

---

### Task 3: Avatar, GroupToken, Polaroid

**Files:**
- Create: `src/ui/Avatar.tsx`, `src/ui/GroupToken.tsx`, `src/ui/Polaroid.tsx`
- Test: `src/ui/Avatar.test.tsx`, `src/ui/GroupToken.test.tsx`, `src/ui/Polaroid.test.tsx`

**Interfaces:**
- Consumes: `usePhotoUrl(photoId?)` from `src/store/usePhotoUrl.ts`; `Player`.
- Produces: `Avatar({ player, size?: 'sm' | 'md' | 'lg', src?: string, empty?: ReactNode })` (sizes 30 / 48 / 60 px; `src` overrides the stored photo, for Setup previews; `empty` replaces the initial); `initialOf(name: string): string`; `GroupToken({ players })` with `role="img"` and name `Group: Alex, Sam`; `Polaroid({ photoId, alt, index })`.

- [ ] **Step 1: Write the failing tests**

`src/ui/Avatar.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Avatar, initialOf } from './Avatar';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));

describe('Avatar', () => {
  it('shows the initial when there is no photo', () => {
    render(<Avatar player={{ id: 'p1', name: 'alex', color: '#FF6B35' }} />);
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('shows the stored photo', () => {
    const { container } = render(<Avatar player={{ id: 'p1', name: 'Alex', color: '#FF6B35', avatarPhotoId: 'ph1' }} />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:ph1');
  });

  it('prefers src over the stored photo', () => {
    const { container } = render(<Avatar src="blob:preview" player={{ id: 'p1', name: 'Alex', color: '#FF6B35', avatarPhotoId: 'ph1' }} />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:preview');
  });

  it('initialOf falls back to ?', () => {
    expect(initialOf('  ')).toBe('?');
  });
});
```

`src/ui/GroupToken.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GroupToken } from './GroupToken';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));

describe('GroupToken', () => {
  it('shows every player face in one token', () => {
    render(<GroupToken players={[{ id: 'p1', name: 'Alex', color: '#FF6B35' }, { id: 'p2', name: 'Sam', color: '#1A659E' }]} />);
    const token = screen.getByRole('img', { name: 'Group: Alex, Sam' });
    expect(token).toHaveTextContent('AS');
  });
});
```

`src/ui/Polaroid.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Polaroid } from './Polaroid';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));

describe('Polaroid', () => {
  it('shows the photo with its alt text', () => {
    render(<Polaroid photoId="ph1" alt="Photo at Curry 36" index={0} />);
    expect(screen.getByAltText('Photo at Curry 36')).toHaveAttribute('src', 'blob:ph1');
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/ui/Avatar.test.tsx src/ui/GroupToken.test.tsx src/ui/Polaroid.test.tsx`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `src/ui/Avatar.tsx`**

```tsx
import type { ReactNode } from 'react';
import type { Player } from '../model/types';
import { usePhotoUrl } from '../store/usePhotoUrl';

const SIZE = {
  sm: { box: 'size-[30px] border-2 text-[13px]', ring: 2 },
  md: { box: 'size-12 border-[3px] text-xl', ring: 3 },
  lg: { box: 'size-[60px] border-[3px] text-2xl', ring: 3 },
};

export const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || '?';

type Props = { player: Player; size?: keyof typeof SIZE; src?: string; empty?: ReactNode };

export function Avatar({ player, size = 'md', src, empty }: Props) {
  const stored = usePhotoUrl(player.avatarPhotoId);
  const url = src ?? stored;
  const s = SIZE[size];
  return (
    <span
      className={`inline-flex flex-none items-center justify-center overflow-hidden rounded-full border-white bg-peach font-display font-semibold text-ink ${s.box}`}
      style={{ boxShadow: `0 0 0 ${s.ring}px ${player.color}` }}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : (empty ?? initialOf(player.name))}
    </span>
  );
}
```

- [ ] **Step 4: Implement `src/ui/GroupToken.tsx`**

```tsx
import type { Player } from '../model/types';
import { Avatar } from './Avatar';

export function GroupToken({ players }: { players: Player[] }) {
  return (
    <div role="img" aria-label={`Group: ${players.map(p => p.name).join(', ')}`}
      className="pointer-events-none flex flex-col items-center">
      <div className="flex items-center rounded-full bg-white py-1 pr-1.5 pl-3.5 shadow-pop-line">
        {players.map(p => (
          <span key={p.id} className="-ml-2.5 flex"><Avatar player={p} size="sm" /></span>
        ))}
      </div>
      <div className="size-0 border-x-[7px] border-t-8 border-x-transparent border-t-white" />
    </div>
  );
}
```

- [ ] **Step 5: Implement `src/ui/Polaroid.tsx`**

```tsx
import { usePhotoUrl } from '../store/usePhotoUrl';

export function Polaroid({ photoId, alt, index }: { photoId: string; alt: string; index: number }) {
  const url = usePhotoUrl(photoId);
  return (
    <div className="bg-white p-[5px] pb-4 shadow-photo" style={{ transform: `rotate(${index % 2 ? 3 : -3}deg)` }}>
      {url
        ? <img src={url} alt={alt} className="block h-[86px] w-full object-cover" />
        : <div className="h-[86px] bg-cream" />}
    </div>
  );
}
```

- [ ] **Step 6: Run tests**

Run: `npx vitest run src/ui/Avatar.test.tsx src/ui/GroupToken.test.tsx src/ui/Polaroid.test.tsx`
Expected: 6 PASS.

- [ ] **Step 7: Commit**

```bash
git add src/ui/Avatar.tsx src/ui/GroupToken.tsx src/ui/Polaroid.tsx src/ui/Avatar.test.tsx src/ui/GroupToken.test.tsx src/ui/Polaroid.test.tsx
git commit -m "feat(ui): Avatar, GroupToken and Polaroid"
```

---

### Task 4: Sheet, Toast, Page, InstallHint

**Files:**
- Create: `src/ui/Sheet.tsx`, `src/ui/Toast.tsx`, `src/ui/Page.tsx`, `src/ui/InstallHint.tsx`
- Test: `src/ui/Sheet.test.tsx`, `src/ui/Toast.test.tsx`, `src/ui/InstallHint.test.tsx`

**Interfaces:**
- Produces: `Sheet({ header, children })` with `data-snap="peek" | "half" | "full"` (starts `half`; handle tap cycles peek → half → full → peek; drag snaps to nearest); `Toast({ message, onDone })` (`role="status"`, calls `onDone` after 2600 ms, renders nothing for `''`); `Page({ children })` full-screen scrolling overlay; `InstallHint()` (shown when `shouldShowInstallBanner(dismissed)` from `src/platform/install.ts` says so: iOS, not installed, not dismissed; dismissal stored in `localStorage['tq-install-hint-dismissed']`, wrapped in try/catch). Its test mocks `../platform/install`, so this task can run before master Task 9.

- [ ] **Step 1: Write the failing tests**

`src/ui/Sheet.test.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Sheet } from './Sheet';

describe('Sheet', () => {
  it('starts half open and cycles on handle tap', () => {
    const { container } = render(<Sheet header={<p>Tabs</p>}><p>List</p></Sheet>);
    const sheet = container.querySelector('section')!;
    const handle = screen.getByRole('button', { name: 'Resize list' });
    expect(sheet).toHaveAttribute('data-snap', 'half');
    fireEvent.click(handle);
    expect(sheet).toHaveAttribute('data-snap', 'full');
    fireEvent.click(handle);
    expect(sheet).toHaveAttribute('data-snap', 'peek');
    fireEvent.click(handle);
    expect(sheet).toHaveAttribute('data-snap', 'half');
    expect(screen.getByText('Tabs')).toBeInTheDocument();
    expect(screen.getByText('List')).toBeInTheDocument();
  });
});
```

`src/ui/Toast.test.tsx`:

```tsx
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Toast } from './Toast';

afterEach(() => vi.useRealTimers());

describe('Toast', () => {
  it('shows the message and clears it after 2.6 s', () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<Toast message="Curry 36 is on the map." onDone={onDone} />);
    expect(screen.getByRole('status')).toHaveTextContent('Curry 36 is on the map.');
    act(() => vi.advanceTimersByTime(2599));
    expect(onDone).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('renders nothing for an empty message', () => {
    render(<Toast message="" onDone={() => {}} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
```

`src/ui/InstallHint.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shouldShowInstallBanner } from '../platform/install';
import { InstallHint } from './InstallHint';

vi.mock('../platform/install', () => ({ shouldShowInstallBanner: vi.fn((dismissed: boolean) => !dismissed) }));

beforeEach(() => {
  localStorage.clear();
  vi.mocked(shouldShowInstallBanner).mockImplementation((dismissed: boolean) => !dismissed);
});

describe('InstallHint', () => {
  it('shows until dismissed, and stays dismissed', async () => {
    const { unmount } = render(<InstallHint />);
    expect(screen.getByText(/Add to Home Screen/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
    unmount();
    render(<InstallHint />);
    expect(shouldShowInstallBanner).toHaveBeenLastCalledWith(true);
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
  });

  it('is hidden when the platform rules say so (installed, or not iOS)', () => {
    vi.mocked(shouldShowInstallBanner).mockReturnValue(false);
    render(<InstallHint />);
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/ui/Sheet.test.tsx src/ui/Toast.test.tsx src/ui/InstallHint.test.tsx`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `src/ui/Sheet.tsx`**

```tsx
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';

type Snap = 'peek' | 'half' | 'full';
const ORDER: Snap[] = ['peek', 'half', 'full'];
const PEEK = 150;
const TOP_GAP = 120;

const heights = (vh: number): Record<Snap, number> => ({ peek: PEEK, half: Math.round(vh * 0.5), full: vh - TOP_GAP });

export function Sheet({ header, children }: { header: ReactNode; children: ReactNode }) {
  const [snap, setSnap] = useState<Snap>('half');
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; h: number } | null>(null);
  const dragged = useRef(false);
  const h = heights(window.innerHeight);

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    start.current = { y: e.clientY, h: h[snap] };
    dragged.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    if (!s) return;
    if (Math.abs(e.clientY - s.y) > 6) dragged.current = true;
    if (dragged.current) setDrag(Math.min(h.full, Math.max(PEEK, s.h + s.y - e.clientY)));
  };
  const up = () => {
    start.current = null;
    if (drag == null) return;
    setSnap(ORDER.reduce((best, k) => (Math.abs(h[k] - drag) < Math.abs(h[best] - drag) ? k : best)));
    setDrag(null);
  };
  const click = () => {
    if (dragged.current) { dragged.current = false; return; }
    setSnap(ORDER[(ORDER.indexOf(snap) + 1) % ORDER.length]);
  };

  return (
    <section data-snap={snap}
      className="absolute inset-x-0 bottom-0 flex flex-col rounded-t-[28px] bg-paper shadow-sheet"
      style={{ height: drag ?? h[snap], transition: drag == null ? 'height 250ms ease' : 'none' }}>
      <button type="button" aria-label="Resize list" onPointerDown={down} onPointerMove={move}
        onPointerUp={up} onPointerCancel={up} onClick={click}
        className="flex h-8 w-full flex-none touch-none items-center justify-center">
        <span className="h-[5px] w-10 rounded-full bg-handle" />
      </button>
      {header}
      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-5 pt-3.5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Implement `src/ui/Toast.tsx`**

```tsx
import { useEffect, useRef } from 'react';

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => done.current(), 2600);
    return () => clearTimeout(t);
  }, [message]);
  if (!message) return null;
  return (
    <div role="status"
      className="fixed inset-x-5 bottom-[max(1.75rem,env(safe-area-inset-bottom))] z-50 rounded-2xl bg-ink px-4 py-3.5 text-[15px] font-bold text-white shadow-toast">
      {message}
    </div>
  );
}
```

- [ ] **Step 5: Implement `src/ui/Page.tsx`**

```tsx
import type { ReactNode } from 'react';

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-paper">
      <div className="mx-auto flex max-w-md flex-col gap-4 px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-9">
        {children}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Implement `src/ui/InstallHint.tsx`**

```tsx
import { useState } from 'react';
import { shouldShowInstallBanner } from '../platform/install';
import { CloseIcon } from './icons';

const KEY = 'tq-install-hint-dismissed';

function wasDismissed() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function InstallHint() {
  const [hidden, setHidden] = useState(() => !shouldShowInstallBanner(wasDismissed()));
  if (hidden) return null;
  const dismiss = () => {
    try { localStorage.setItem(KEY, '1'); } catch { /* private mode: hide for this session only */ }
    setHidden(true);
  };
  return (
    <div role="note" className="flex flex-none items-center gap-2 rounded-2xl bg-peach py-1 pr-1 pl-4 text-sm text-ink shadow-pop-peach">
      <p className="m-0 flex-1">Add TripUs to your Home Screen so it opens without signal: tap <b>Share</b>, then <b>Add to Home Screen</b>.</p>
      <button type="button" aria-label="Dismiss" onClick={dismiss} className="flex size-11 flex-none items-center justify-center text-ink">
        <CloseIcon />
      </button>
    </div>
  );
}
```

- [ ] **Step 7: Run tests**

Run: `npx vitest run src/ui/Sheet.test.tsx src/ui/Toast.test.tsx src/ui/InstallHint.test.tsx`
Expected: 5 PASS.

- [ ] **Step 8: Commit**

```bash
git add src/ui/Sheet.tsx src/ui/Toast.tsx src/ui/Page.tsx src/ui/InstallHint.tsx src/ui/Sheet.test.tsx src/ui/Toast.test.tsx src/ui/InstallHint.test.tsx
git commit -m "feat(ui): Sheet, Toast, Page and InstallHint"
```

---

### Task 5: Map style and geometry

**Files:**
- Create: `src/map/style.ts`, `src/map/geometry.ts`
- Test: `src/map/style.test.ts`, `src/map/geometry.test.ts`

**Interfaces:**
- Consumes: `C` from `src/ui/theme.ts`.
- Consumes: `LatLng` from `src/model/types.ts`; `C`.
- Produces: `STYLE: StyleSpecification`; `trailGeoJson(points: LatLng[])` (GeoJSON LineString, `[lng, lat]` order); `boundsOf(points: LatLng[]): [[number, number], [number, number]]`; `easeInOut(t)`; `lerp(a, b, t)`; `animateMarker(marker, from, to, ms = 900, raf?, caf?): () => void` (cancel snaps the marker to `to`).

- [ ] **Step 1: Write the failing tests**

`src/map/style.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { STYLE } from './style';

const layer = (id: string) => STYLE.layers.find(l => l.id === id) as { paint: Record<string, unknown> };

describe('storybook map style', () => {
  it('uses the spec map colours', () => {
    expect(layer('land').paint['background-color']).toBe('#EFEFD0');
    expect(layer('water').paint['fill-color']).toBe('#BFD7EA');
    expect(layer('park').paint['fill-color']).toBe('#E3E6BE');
    expect(layer('roads').paint['line-color']).toBe('#FFFFFF');
  });

  it('reads OpenFreeMap tiles', () => {
    expect(STYLE.sources.omt).toMatchObject({ type: 'vector', url: 'https://tiles.openfreemap.org/planet' });
  });
});
```

`src/map/geometry.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { animateMarker, boundsOf, lerp, trailGeoJson } from './geometry';

describe('geometry', () => {
  it('trailGeoJson orders coordinates as [lng, lat]', () => {
    const f = trailGeoJson([{ lat: 52.5, lng: 13.4 }, { lat: 52.4, lng: 13.3 }]);
    expect(f.geometry.coordinates).toEqual([[13.4, 52.5], [13.3, 52.4]]);
  });

  it('boundsOf returns south-west and north-east corners', () => {
    expect(boundsOf([{ lat: 52.5, lng: 13.4 }, { lat: 52.4, lng: 13.5 }])).toEqual([[13.4, 52.4], [13.5, 52.5]]);
  });

  it('lerp is halfway at 0.5', () => {
    expect(lerp({ lat: 0, lng: 0 }, { lat: 2, lng: 4 }, 0.5)).toEqual({ lat: 1, lng: 2 });
  });

  it('animateMarker moves from start to end over the duration', () => {
    const frames: ((ts: number) => void)[] = [];
    const raf = (cb: (ts: number) => void) => frames.push(cb);
    const seen: [number, number][] = [];
    const marker = { setLngLat: (ll: [number, number]) => seen.push(ll) };
    animateMarker(marker, { lat: 0, lng: 0 }, { lat: 10, lng: 20 }, 900, raf, () => {});
    frames.shift()!(1000);
    expect(seen.at(-1)).toEqual([0, 0]);
    frames.shift()!(1450);
    expect(seen.at(-1)).toEqual([10, 5]);
    frames.shift()!(1900);
    expect(seen.at(-1)).toEqual([20, 10]);
    expect(frames).toHaveLength(0);
  });

  it('cancel snaps to the end', () => {
    const seen: [number, number][] = [];
    const cancel = animateMarker({ setLngLat: ll => seen.push(ll) }, { lat: 0, lng: 0 }, { lat: 1, lng: 2 }, 900, () => 1, () => {});
    cancel();
    expect(seen.at(-1)).toEqual([2, 1]);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/map/style.test.ts src/map/geometry.test.ts`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `src/map/style.ts`**

```ts
import type { StyleSpecification } from 'maplibre-gl';
import { C } from '../ui/theme';

const MAJOR = ['motorway', 'trunk', 'primary'];

// OpenMapTiles schema layers served by OpenFreeMap. Glyphs are Noto Sans: MapLibre cannot render Fredoka from CSS.
export const STYLE: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': C.cream } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.park } },
    {
      id: 'green', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood']]],
      paint: { 'fill-color': C.park },
    },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.water } },
    {
      id: 'river', type: 'line', source: 'omt', 'source-layer': 'waterway',
      paint: { 'line-color': C.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 16, 6] },
    },
    {
      id: 'roads', type: 'line', source: 'omt', 'source-layer': 'transportation',
      filter: ['match', ['get', 'class'], [...MAJOR, 'secondary', 'tertiary', 'minor', 'service'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': C.white,
        'line-width': ['interpolate', ['exponential', 1.5], ['zoom'],
          11, ['match', ['get', 'class'], MAJOR, 2, 0.5],
          17, ['match', ['get', 'class'], MAJOR, 18, ['secondary', 'tertiary'], 12, 6]],
      },
    },
    {
      id: 'districts', type: 'symbol', source: 'omt', 'source-layer': 'place',
      filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
      layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-size': 12 },
      paint: { 'text-color': C.navy, 'text-halo-color': C.cream, 'text-halo-width': 1.5 },
    },
  ],
};
```

- [ ] **Step 4: Implement `src/map/geometry.ts`**

```ts
import type { LatLng } from '../model/types';

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const lerp = (a: LatLng, b: LatLng, t: number): LatLng => ({
  lat: a.lat + (b.lat - a.lat) * t,
  lng: a.lng + (b.lng - a.lng) * t,
});

export function trailGeoJson(points: LatLng[]): GeoJSON.Feature<GeoJSON.LineString> {
  return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points.map(p => [p.lng, p.lat]) } };
}

export function boundsOf(points: LatLng[]): [[number, number], [number, number]] {
  const lngs = points.map(p => p.lng);
  const lats = points.map(p => p.lat);
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
}

type Movable = { setLngLat(ll: [number, number]): unknown };

export function animateMarker(
  marker: Movable, from: LatLng, to: LatLng, ms = 900,
  raf: (cb: (ts: number) => void) => number = requestAnimationFrame,
  caf: (id: number) => void = cancelAnimationFrame,
): () => void {
  let id = 0;
  let t0: number | null = null;
  const step = (now: number) => {
    t0 ??= now;
    const t = ms <= 0 ? 1 : Math.min(1, (now - t0) / ms);
    const p = lerp(from, to, easeInOut(t));
    marker.setLngLat([p.lng, p.lat]);
    if (t < 1) id = raf(step);
  };
  id = raf(step);
  return () => { caf(id); marker.setLngLat([to.lng, to.lat]); };
}
```

- [ ] **Step 5: Run tests**

Run: `npx vitest run src/map/style.test.ts src/map/geometry.test.ts`
Expected: 7 PASS.

- [ ] **Step 6: Commit**

```bash
git add src/map/style.ts src/map/geometry.ts src/map/style.test.ts src/map/geometry.test.ts
git commit -m "feat(map): storybook style and trail geometry"
```

---

### Task 6: Pins and TripMap

**Files:**
- Create: `src/map/Pin.tsx`, `src/map/TripMap.tsx`, `src/test/maplibreMock.ts`
- Test: `src/map/Pin.test.tsx`, `src/map/TripMap.test.tsx`

**Interfaces:**
- Consumes: `tokenPosition(trip)`, `trailPoints(trip)` from `src/model/rules.ts`; `LatLng` (model types); `STYLE`, `trailGeoJson`, `boundsOf`, `animateMarker`; `GroupToken`; icons; `C`.
- Produces: `Pin({ place, onOpen? })` (button named after the place, `data-reached`, grey ring `#DDD8BC` and icon `#8A94A0` until reached, then Blue for Visit / `#E8541E` for Eat); `HomePin()`; `TripMap({ trip, onOpenPlace?, interactive? = true, fitPadding? , className? })`; test mock `FakeMap`, `FakeMarker`, `resetMapMocks()`.

- [ ] **Step 1: Write `src/test/maplibreMock.ts`**

```ts
import { vi } from 'vitest';

type Handler = (e?: unknown) => void;

export class FakeMap {
  static instances: FakeMap[] = [];
  handlers: Record<string, Handler[]> = {};
  sources: Record<string, { data: unknown; setData(d: unknown): void }> = {};
  layers: unknown[] = [];
  fitBounds = vi.fn();
  easeTo = vi.fn();
  remove = vi.fn();
  constructor(public options: Record<string, unknown>) { FakeMap.instances.push(this); }
  on(event: string, cb: Handler) { (this.handlers[event] ??= []).push(cb); return this; }
  fire(event: string, e?: unknown) { this.handlers[event]?.forEach(cb => cb(e)); }
  addSource(id: string, spec: { data: unknown }) {
    const src = { data: spec.data, setData(d: unknown) { src.data = d; } };
    this.sources[id] = src;
  }
  getSource(id: string) { return this.sources[id]; }
  addLayer(layer: unknown) { this.layers.push(layer); }
}

export class FakeMarker {
  static instances: FakeMarker[] = [];
  lngLat: [number, number] | null = null;
  removed = false;
  handlers: Record<string, Handler[]> = {};
  constructor(public options: { element?: HTMLElement; draggable?: boolean } = {}) { FakeMarker.instances.push(this); }
  setLngLat(ll: [number, number] | { lng: number; lat: number }) {
    this.lngLat = Array.isArray(ll) ? ll : [ll.lng, ll.lat];
    return this;
  }
  getLngLat() { return { lng: this.lngLat![0], lat: this.lngLat![1] }; }
  getElement() { return this.options.element!; }
  addTo() { return this; }
  remove() { this.removed = true; return this; }
  on(event: string, cb: Handler) { (this.handlers[event] ??= []).push(cb); return this; }
  fire(event: string) { this.handlers[event]?.forEach(cb => cb()); }
}

export function resetMapMocks() {
  FakeMap.instances = [];
  FakeMarker.instances = [];
}

export default { Map: FakeMap, Marker: FakeMarker };
```

- [ ] **Step 2: Write the failing tests**

`src/map/Pin.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makePlace } from '../test/fixtures';
import { Pin } from './Pin';

describe('Pin', () => {
  it('is grey until reached', () => {
    render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel' })} />);
    const pin = screen.getByRole('button', { name: 'Museumsinsel' });
    expect(pin).toHaveAttribute('data-reached', 'false');
    expect(pin).toHaveStyle({ borderColor: '#DDD8BC' });
  });

  it('turns Blue for a reached Visit place and Eat-orange for a reached Eat place', () => {
    const { rerender } = render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel', reachedAt: 5 })} />);
    expect(screen.getByRole('button', { name: 'Museumsinsel' })).toHaveStyle({ borderColor: '#1A659E' });
    rerender(<Pin place={makePlace({ id: 'b', name: 'Curry 36', category: 'eat', reachedAt: 5 })} />);
    expect(screen.getByRole('button', { name: 'Curry 36' })).toHaveStyle({ borderColor: '#E8541E' });
  });

  it('opens the place on tap', async () => {
    const onOpen = vi.fn();
    render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel' })} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: 'Museumsinsel' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
```

`src/map/TripMap.test.tsx`:

```tsx
import { act, fireEvent, render, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tokenPosition, trailPoints } from '../model/rules';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { FakeMap, FakeMarker, resetMapMocks } from '../test/maplibreMock';
import { TripMap } from './TripMap';

vi.mock('maplibre-gl', async () => ({ default: (await import('../test/maplibreMock')).default }));
vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));

const places = [
  makePlace({ id: 'a', name: 'Brandenburger Tor', lat: 52.5163, lng: 13.3777, reachedAt: at('2026-12-05', '10:00') }),
  makePlace({ id: 'b', name: 'Curry 36', category: 'eat', lat: 52.4935, lng: 13.3878 }),
];

beforeEach(resetMapMocks);

describe('TripMap', () => {
  it('adds Home, the token and one pin per place', () => {
    const trip = makeTrip({ places });
    render(<TripMap trip={trip} />);
    expect(FakeMarker.instances).toHaveLength(2 + places.length);
    const token = FakeMarker.instances.find(m => within(m.getElement()).queryByRole('img', { name: 'Group: Alex, Sam' }))!;
    const pos = tokenPosition(trip);
    expect(token.lngLat).toEqual([pos.lng, pos.lat]);
  });

  it('draws the trail through reached places once the map loads', () => {
    const trip = makeTrip({ places });
    render(<TripMap trip={trip} />);
    act(() => FakeMap.instances[0].fire('load'));
    const data = FakeMap.instances[0].sources.trail.data as GeoJSON.Feature<GeoJSON.LineString>;
    expect(data.geometry.coordinates).toEqual(trailPoints(trip).map(p => [p.lng, p.lat]));
  });

  it('opens a place when its pin is tapped', () => {
    const onOpenPlace = vi.fn();
    render(<TripMap trip={makeTrip({ places })} onOpenPlace={onOpenPlace} />);
    const pin = FakeMarker.instances.find(m => within(m.getElement()).queryByRole('button', { name: 'Curry 36' }))!;
    fireEvent.click(within(pin.getElement()).getByRole('button', { name: 'Curry 36' }));
    expect(onOpenPlace).toHaveBeenCalledWith('b');
  });

  it('pans to the token when a new place is reached', () => {
    const trip = makeTrip({ places });
    const { rerender } = render(<TripMap trip={trip} />);
    const reached = { ...places[1], reachedAt: at('2026-12-05', '13:00') };
    rerender(<TripMap trip={{ ...trip, places: [places[0], reached] }} />);
    expect(FakeMap.instances[0].easeTo).toHaveBeenCalledWith(expect.objectContaining({ center: [reached.lng, reached.lat] }));
  });

  it('removes the pin of a deleted place', () => {
    const trip = makeTrip({ places });
    const { rerender } = render(<TripMap trip={trip} />);
    rerender(<TripMap trip={{ ...trip, places: [places[0]] }} />);
    expect(FakeMarker.instances.filter(m => m.removed)).toHaveLength(1);
  });
});
```

- [ ] **Step 3: Run them to see them fail**

Run: `npx vitest run src/map/Pin.test.tsx src/map/TripMap.test.tsx`
Expected: FAIL, modules not found.

- [ ] **Step 4: Implement `src/map/Pin.tsx`**

```tsx
import type { Place } from '../model/types';
import { EatIcon, HomeIcon, VisitIcon } from '../ui/icons';
import { C } from '../ui/theme';

export function Pin({ place, onOpen }: { place: Place; onOpen?: () => void }) {
  const reached = place.reachedAt != null;
  const accent = place.category === 'visit' ? C.blue : C.eat;
  const Icon = place.category === 'visit' ? VisitIcon : EatIcon;
  return (
    <button type="button" aria-label={place.name} onClick={onOpen} data-reached={reached}
      className="flex size-11 items-center justify-center rounded-full border-[3px] bg-white p-0 shadow-[0_3px_0_rgba(13,43,69,0.18)]"
      style={{ borderColor: reached ? accent : C.ringIdle }}>
      <Icon style={{ color: reached ? accent : C.pinIdle }} />
    </button>
  );
}

export function HomePin() {
  return (
    <div className="flex flex-col items-center">
      <span className="flex size-10 items-center justify-center rounded-full border-[3px] border-ink bg-white text-ink">
        <HomeIcon />
      </span>
      <span className="mt-0.5 rounded-full bg-ink px-2 font-display text-[11px] font-medium text-white">Home</span>
    </div>
  );
}
```

- [ ] **Step 5: Implement `src/map/TripMap.tsx`**

```tsx
import maplibregl, { type GeoJSONSource, type PaddingOptions } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tokenPosition, trailPoints } from '../model/rules';
import type { LatLng, Trip } from '../model/types';
import { GroupToken } from '../ui/GroupToken';
import { C } from '../ui/theme';
import { animateMarker, boundsOf, trailGeoJson } from './geometry';
import { HomePin, Pin } from './Pin';
import { STYLE } from './style';

type Props = {
  trip: Trip;
  onOpenPlace?: (id: string) => void;
  interactive?: boolean;
  fitPadding?: number | PaddingOptions;
  className?: string;
};

const MAIN_PADDING: PaddingOptions = { top: 140, bottom: 300, left: 48, right: 48 };
const ll = (p: LatLng): [number, number] => [p.lng, p.lat];

export function TripMap({ trip, onOpenPlace, interactive = true, fitPadding = MAIN_PADDING, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const home = useRef<maplibregl.Marker | null>(null);
  const token = useRef<maplibregl.Marker | null>(null);
  const tokenAt = useRef<LatLng>(tokenPosition(trip));
  const pins = useRef<Record<string, maplibregl.Marker>>({});
  const pinEls = useRef<Record<string, HTMLDivElement>>({});
  const [homeEl] = useState(() => document.createElement('div'));
  const [tokenEl] = useState(() => {
    const el = document.createElement('div');
    el.style.zIndex = '2';
    return el;
  });
  const [loaded, setLoaded] = useState(false);
  const elFor = (id: string) => (pinEls.current[id] ??= document.createElement('div'));

  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current!, style: STYLE, center: ll(trip.home), zoom: 13, interactive,
      attributionControl: { compact: true },
    });
    map.current = m;
    home.current = new maplibregl.Marker({ element: homeEl }).setLngLat(ll(trip.home)).addTo(m);
    token.current = new maplibregl.Marker({ element: tokenEl, anchor: 'bottom' }).setLngLat(ll(tokenAt.current)).addTo(m);
    m.on('load', () => {
      m.addSource('trail', { type: 'geojson', data: trailGeoJson(trailPoints(trip)) });
      m.addLayer({
        id: 'trail', type: 'line', source: 'trail',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': C.orange, 'line-width': 5, 'line-dasharray': [0.1, 2.2] },
      });
      const pts = [trip.home, ...trip.places];
      if (pts.length > 1) m.fitBounds(boundsOf(pts), { padding: fitPadding, maxZoom: 15, duration: 0 });
      setLoaded(true);
    });
    return () => { m.remove(); map.current = null; };
    // mount-only: the effects below sync later trip changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { home.current?.setLngLat(ll(trip.home)); }, [trip.home]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    for (const p of trip.places) {
      if (pins.current[p.id]) pins.current[p.id].setLngLat(ll(p));
      else pins.current[p.id] = new maplibregl.Marker({ element: elFor(p.id) }).setLngLat(ll(p)).addTo(m);
    }
    const ids = new Set(trip.places.map(p => p.id));
    for (const id of Object.keys(pins.current)) {
      if (ids.has(id)) continue;
      pins.current[id].remove();
      delete pins.current[id];
      delete pinEls.current[id];
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.places]);

  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('trail') as GeoJSONSource | undefined)?.setData(trailGeoJson(trailPoints(trip)));
  }, [loaded, trip]);

  const pos = tokenPosition(trip);
  useEffect(() => {
    const from = tokenAt.current;
    if (!token.current || (from.lat === pos.lat && from.lng === pos.lng)) return;
    tokenAt.current = pos;
    map.current?.easeTo({ center: ll(pos), padding: fitPadding, duration: 900 });
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return animateMarker(token.current, from, pos, reduce ? 0 : 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos.lat, pos.lng]);

  return (
    <div ref={box} className={className}>
      {createPortal(<HomePin />, homeEl)}
      {createPortal(<GroupToken players={trip.players} />, tokenEl)}
      {trip.places.map(p =>
        createPortal(<Pin place={p} onOpen={onOpenPlace && (() => onOpenPlace(p.id))} />, elFor(p.id), p.id))}
    </div>
  );
}
```

- [ ] **Step 6: Run tests**

Run: `npx vitest run src/map/Pin.test.tsx src/map/TripMap.test.tsx`
Expected: 8 PASS. If "requestAnimationFrame is not defined" appears, set `environmentOptions: { jsdom: { pretendToBeVisual: true } }` in the Vitest config (master-owned file; tell the master planner).

- [ ] **Step 7: Commit**

```bash
git add src/map/Pin.tsx src/map/TripMap.tsx src/test/maplibreMock.ts src/map/Pin.test.tsx src/map/TripMap.test.tsx
git commit -m "feat(map): TripMap with pins, dotted trail and animated group token"
```

---

### Task 7: PinPicker (draggable pin)

**Files:**
- Create: `src/map/PinPicker.tsx`
- Test: `src/map/PinPicker.test.tsx`

**Interfaces:**
- Consumes: `STYLE`, `C`; `LatLng` from `src/model/types.ts`.
- Produces: `PinPicker({ value: LatLng, onChange: (p: LatLng) => void, className? })` — mounts at `value`, calls `onChange` after a drag or a tap on the map. Later `value` changes are ignored (the marker owns the position).

- [ ] **Step 1: Write the failing test**

```tsx
import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeMap, FakeMarker, resetMapMocks } from '../test/maplibreMock';
import { PinPicker } from './PinPicker';

vi.mock('maplibre-gl', async () => ({ default: (await import('../test/maplibreMock')).default }));

beforeEach(resetMapMocks);

describe('PinPicker', () => {
  it('starts at the value with a draggable pin', () => {
    render(<PinPicker value={{ lat: 52.5, lng: 13.4 }} onChange={() => {}} />);
    expect(FakeMarker.instances[0].options.draggable).toBe(true);
    expect(FakeMarker.instances[0].lngLat).toEqual([13.4, 52.5]);
  });

  it('reports the new spot after a drag', () => {
    const onChange = vi.fn();
    render(<PinPicker value={{ lat: 52.5, lng: 13.4 }} onChange={onChange} />);
    const marker = FakeMarker.instances[0];
    marker.setLngLat([13.41, 52.51]);
    act(() => marker.fire('dragend'));
    expect(onChange).toHaveBeenCalledWith({ lat: 52.51, lng: 13.41 });
  });

  it('moves the pin to a tapped spot', () => {
    const onChange = vi.fn();
    render(<PinPicker value={{ lat: 52.5, lng: 13.4 }} onChange={onChange} />);
    act(() => FakeMap.instances[0].fire('click', { lngLat: { lat: 52.52, lng: 13.42 } }));
    expect(FakeMarker.instances[0].lngLat).toEqual([13.42, 52.52]);
    expect(onChange).toHaveBeenCalledWith({ lat: 52.52, lng: 13.42 });
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/map/PinPicker.test.tsx`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `src/map/PinPicker.tsx`**

```tsx
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef } from 'react';
import { C } from '../ui/theme';
import type { LatLng } from '../model/types';
import { STYLE } from './style';

type Props = { value: LatLng; onChange: (p: LatLng) => void; className?: string };

export function PinPicker({ value, onChange, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const changed = useRef(onChange);
  changed.current = onChange;

  useEffect(() => {
    const map = new maplibregl.Map({ container: box.current!, style: STYLE, center: [value.lng, value.lat], zoom: 15 });
    const marker = new maplibregl.Marker({ draggable: true, color: C.orange }).setLngLat([value.lng, value.lat]).addTo(map);
    marker.on('dragend', () => {
      const p = marker.getLngLat();
      changed.current({ lat: p.lat, lng: p.lng });
    });
    map.on('click', e => {
      const { lngLat } = e as { lngLat: LatLng };
      marker.setLngLat([lngLat.lng, lngLat.lat]);
      changed.current({ lat: lngLat.lat, lng: lngLat.lng });
    });
    return () => map.remove();
    // mount-only: after mount the marker owns the position
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={box} role="application" aria-label="Map. Drag the pin or tap the right spot." className={className} />;
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/map/PinPicker.test.tsx`
Expected: 3 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/map/PinPicker.tsx src/map/PinPicker.test.tsx
git commit -m "feat(map): PinPicker with draggable pin"
```

---

### Task 8: Date helpers and Setup screen

**Files:**
- Create: `src/screens/dates.ts`, `src/screens/Setup.tsx`
- Test: `src/screens/dates.test.ts`, `src/screens/Setup.test.tsx`

**Interfaces:**
- Consumes: `geocode(address, near)`; `PLAYER_COLORS`, `Player` (model types); `Store` (`createTrip` resolves to the new `Trip`, contract request 1), `Toast`; `Avatar`, `Button`, `IconButton`, `Page`, `InstallHint`, icons.
- Produces: `dateOfDay(trip, day): string` (`Sat 5 Dec`); `shortDate(ymd): string` (`5 Dec`); `Setup({ store, toast, onDone, onBack? })` — `onBack` present means trip-settings mode.

- [ ] **Step 1: Write the failing tests**

`src/screens/dates.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { makeTrip } from '../test/fixtures';
import { dateOfDay, shortDate } from './dates';

const trip = makeTrip(); // 5–10 Dec 2026, 6 days

describe('dates', () => {
  it('dateOfDay and shortDate format in en-GB', () => {
    expect(dateOfDay(trip, 1)).toBe('Sat 5 Dec');
    expect(dateOfDay(trip, 2)).toBe('Sun 6 Dec');
    expect(shortDate('2026-12-10')).toBe('10 Dec');
  });
});
```

`src/screens/Setup.test.tsx`:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { geocode } from '../geo/geocode';
import { fakeStore } from '../test/fakeStore';
import { makeTrip } from '../test/fixtures';
import { Setup } from './Setup';

vi.mock('../geo/geocode', () => ({ geocode: vi.fn() }));
vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));

beforeEach(() => {
  vi.mocked(geocode).mockReset().mockResolvedValue({ lat: 52.53, lng: 13.4 });
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

async function fillNewTrip() {
  await userEvent.type(screen.getByLabelText('Destination'), 'Berlin');
  fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2026-12-05' } });
  fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2026-12-10' } });
  await userEvent.type(screen.getByLabelText('Home base'), 'Torstraße 1, 10119 Berlin');
  await userEvent.type(screen.getByLabelText('Name'), 'Alex');
}

describe('Setup (new trip)', () => {
  it('geocodes Home and creates the trip', async () => {
    const store = fakeStore(null);
    const onDone = vi.fn();
    render(<Setup store={store} toast={vi.fn()} onDone={onDone} />);
    await fillNewTrip();
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(geocode).toHaveBeenCalledWith('Torstraße 1, 10119 Berlin', 'Berlin');
    expect(store.createTrip).toHaveBeenCalledWith({
      destination: 'Berlin',
      startDate: '2026-12-05',
      endDate: '2026-12-10',
      home: { address: 'Torstraße 1, 10119 Berlin', lat: 52.53, lng: 13.4 },
      players: [{ name: 'Alex' }],
    });
  });

  it('saves a picked profile photo after the trip exists', async () => {
    const store = fakeStore(null);
    render(<Setup store={store} toast={vi.fn()} onDone={vi.fn()} />);
    await fillNewTrip();
    const file = new File(['x'], 'alex.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByLabelText('Profile picture for Alex'), file);
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(store.setAvatar).toHaveBeenCalled());
    expect(store.setAvatar).toHaveBeenCalledWith('p1', file); // id from the Trip createTrip resolved to
  });

  it('matches each avatar to its player by position, skipping unnamed players', async () => {
    const store = fakeStore(null);
    render(<Setup store={store} toast={vi.fn()} onDone={vi.fn()} />);
    await fillNewTrip();
    await userEvent.click(screen.getByRole('button', { name: '+ Add player' }));
    await userEvent.click(screen.getByRole('button', { name: '+ Add player' }));
    await userEvent.type(screen.getAllByLabelText('Name')[2], 'Sam');
    const file = new File(['s'], 'sam.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByLabelText('Profile picture for Sam'), file);
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(store.setAvatar).toHaveBeenCalled());
    expect(vi.mocked(store.createTrip).mock.calls[0][0].players).toEqual([{ name: 'Alex' }, { name: 'Sam' }]);
    expect(store.setAvatar).toHaveBeenCalledWith('p2', file);
  });

  it('needs a player name', async () => {
    const store = fakeStore(null);
    const toast = vi.fn();
    render(<Setup store={store} toast={toast} onDone={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Destination'), 'Berlin');
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2026-12-05' } });
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2026-12-10' } });
    await userEvent.type(screen.getByLabelText('Home base'), 'Torstraße 1');
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    expect(toast).toHaveBeenCalledWith('Add at least one player name.');
    expect(store.createTrip).not.toHaveBeenCalled();
  });

  it('rejects a last day before the first day', async () => {
    const toast = vi.fn();
    render(<Setup store={fakeStore(null)} toast={toast} onDone={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Destination'), 'Berlin');
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2026-12-05' } });
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    expect(toast).toHaveBeenCalledWith("The last day can't be before the first day.");
  });

  it('stops when Home cannot be found', async () => {
    vi.mocked(geocode).mockResolvedValue(null);
    const store = fakeStore(null);
    const toast = vi.fn();
    render(<Setup store={store} toast={toast} onDone={vi.fn()} />);
    await fillNewTrip();
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("Couldn't find your home base. Check the address and your signal."));
    expect(store.createTrip).not.toHaveBeenCalled();
  });
});

describe('Setup (trip settings)', () => {
  it('prefills the trip and saves without re-geocoding an unchanged Home', async () => {
    const trip = makeTrip();
    const store = fakeStore(trip);
    const onDone = vi.fn();
    render(<Setup store={store} toast={vi.fn()} onDone={onDone} onBack={vi.fn()} />);
    expect(screen.getByLabelText('Destination')).toHaveValue('Berlin');
    expect(screen.getAllByLabelText('Name').map(i => (i as HTMLInputElement).value)).toEqual(['Alex', 'Sam']);
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(geocode).not.toHaveBeenCalled();
    expect(store.updateTrip).toHaveBeenCalledWith(expect.objectContaining({ home: trip.home, players: trip.players }));
  });

  it('gives a player added later the next ring colour', async () => {
    const store = fakeStore(makeTrip());
    render(<Setup store={store} toast={vi.fn()} onDone={vi.fn()} onBack={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: '+ Add player' }));
    await userEvent.type(screen.getAllByLabelText('Name')[2], 'Kim');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(store.updateTrip).toHaveBeenCalled());
    const players = vi.mocked(store.updateTrip).mock.calls[0][0].players!;
    expect(players[2]).toEqual({ id: expect.any(String), name: 'Kim', color: '#004E89' });
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/screens/dates.test.ts src/screens/Setup.test.tsx`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `src/screens/dates.ts`**

```ts
import type { Trip } from '../model/types';

const localDate = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function dateOfDay(trip: Trip, day: number): string {
  const d = localDate(trip.startDate);
  d.setDate(d.getDate() + day - 1);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
}

export const shortDate = (ymd: string) => localDate(ymd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
```

- [ ] **Step 4: Implement `src/screens/Setup.tsx`**

```tsx
import { useEffect, useRef, useState } from 'react';
import { geocode } from '../geo/geocode';
import { PLAYER_COLORS, type Player } from '../model/types';
import { Avatar } from '../ui/Avatar';
import { Button, IconButton } from '../ui/Button';
import { CameraIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '../ui/icons';
import { InstallHint } from '../ui/InstallHint';
import { Page } from '../ui/Page';
import type { Store, Toast } from './types';

type DraftPlayer = Player & { file?: File; preview?: string };

const newPlayer = (i: number): DraftPlayer => ({ id: crypto.randomUUID(), name: '', color: PLAYER_COLORS[i % PLAYER_COLORS.length] });

const INPUT = 'h-12 rounded-[14px] border-2 border-line bg-paper px-3.5 text-base font-normal text-ink';
const LABEL = 'flex flex-col gap-1.5 text-sm font-bold';

type Props = { store: Store; toast: Toast; onDone: () => void; onBack?: () => void };

export function Setup({ store, toast, onDone, onBack }: Props) {
  const trip = store.trip;
  const [dest, setDest] = useState(trip?.destination ?? '');
  const [start, setStart] = useState(trip?.startDate ?? '');
  const [end, setEnd] = useState(trip?.endDate ?? '');
  const [home, setHome] = useState(trip?.home.address ?? '');
  const [players, setPlayers] = useState<DraftPlayer[]>(trip?.players ?? [newPlayer(0)]);
  const [busy, setBusy] = useState(false);
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach(u => URL.revokeObjectURL(u)), []);

  const patch = (id: string, p: Partial<DraftPlayer>) => setPlayers(ps => ps.map(x => (x.id === id ? { ...x, ...p } : x)));

  function pickPhoto(id: string, file?: File) {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    previews.current.push(preview);
    patch(id, { file, preview });
  }

  function problem(): string | null {
    if (!dest.trim()) return 'Add a destination.';
    if (!start || !end) return 'Pick the first and last day.';
    if (end < start) return "The last day can't be before the first day.";
    if (!home.trim()) return 'Add your home base address.';
    if (!players.some(p => p.name.trim())) return 'Add at least one player name.';
    return null;
  }

  async function save() {
    const msg = problem();
    if (msg) { toast(msg); return; }
    setBusy(true);
    try {
      let homeBase = trip?.home;
      if (!homeBase || homeBase.address !== home.trim()) {
        const hit = await geocode(home.trim(), dest.trim());
        if (!hit) { toast("Couldn't find your home base. Check the address and your signal."); return; }
        homeBase = { address: home.trim(), lat: hit.lat, lng: hit.lng };
      }
      const kept = players.filter(p => p.name.trim());
      const base = { destination: dest.trim(), startDate: start, endDate: end, home: homeBase };
      // New trip: the store makes player ids and colours. Edit: keep full Player objects.
      let ids = kept.map(p => p.id);
      if (trip) {
        await store.updateTrip({ ...base, players: kept.map(({ file: _file, preview: _preview, ...p }) => ({ ...p, name: p.name.trim() })) });
      } else {
        const created = await store.createTrip({ ...base, players: kept.map(p => ({ name: p.name.trim() })) });
        ids = created.players.map(p => p.id);
      }
      for (const [i, p] of kept.entries()) if (p.file) await store.setAvatar(ids[i], p.file);
      onDone();
    } catch {
      toast("Couldn't save the trip. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page>
      {onBack
        ? <><IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
            <h1 className="m-0 font-display text-3xl font-semibold text-navy">Trip settings</h1></>
        : <div className="flex flex-col gap-1.5 pt-6">
            <h1 className="m-0 font-hand text-5xl text-navy">TripUs</h1>
            <p className="m-0 text-muted">Plan it like a quest. Keep it like a scrapbook.</p>
          </div>}
      {!onBack && <InstallHint />}

      <div className="flex flex-col gap-3.5 rounded-[20px] bg-white p-[18px] shadow-card">
        <label className={LABEL}>Destination
          <input className={INPUT} value={dest} onChange={e => setDest(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <label className={LABEL}>First day
            <input type="date" className={INPUT} value={start} onChange={e => setStart(e.target.value)} />
          </label>
          <label className={LABEL}>Last day
            <input type="date" className={INPUT} value={end} min={start || undefined} onChange={e => setEnd(e.target.value)} />
          </label>
        </div>
        <label className={LABEL}>Home base
          <input className={INPUT} value={home} placeholder="Hotel or Airbnb address" onChange={e => setHome(e.target.value)} />
        </label>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="m-0 font-display text-[22px] font-semibold">Players</h2>
        <p className="m-0 text-sm text-muted">Tap a circle to add a profile picture.</p>
        {players.map((p, i) => {
          const label = p.name.trim() || `Player ${i + 1}`;
          return (
            <div key={p.id} className="flex items-center gap-3.5 rounded-[20px] bg-white py-3 pr-3 pl-3.5 shadow-card">
              <label className="relative cursor-pointer">
                <Avatar player={p} size="lg" src={p.preview} empty={<CameraIcon width={26} height={26} />} />
                <input type="file" accept="image/*" aria-label={`Profile picture for ${label}`}
                  className="absolute size-px opacity-0" onChange={e => pickPhoto(p.id, e.target.files?.[0])} />
              </label>
              <label className="flex flex-1 flex-col gap-1 text-xs font-bold text-muted">Name
                <input className={`${INPUT} h-11 rounded-xl`} value={p.name} placeholder="Player name"
                  onChange={e => patch(p.id, { name: e.target.value })} />
              </label>
              {players.length > 1 && (
                <button type="button" aria-label={`Remove ${label}`} className="flex size-11 flex-none items-center justify-center text-muted"
                  onClick={() => setPlayers(ps => ps.filter(x => x.id !== p.id))}>
                  <CloseIcon />
                </button>
              )}
            </div>
          );
        })}
        <Button variant="secondary" onClick={() => setPlayers(ps => [...ps, newPlayer(ps.length)])}>+ Add player</Button>
      </section>

      <Button onClick={save} disabled={busy} className="mt-1">
        {onBack ? 'Save changes' : <>Start the quest <ChevronRightIcon /></>}
      </Button>
    </Page>
  );
}
```

Note: the button's accessible name is "Start the quest" because the chevron is `aria-hidden`.

- [ ] **Step 5: Run tests**

Run: `npx vitest run src/screens/dates.test.ts src/screens/Setup.test.tsx`
Expected: 9 PASS.

- [ ] **Step 6: Commit**

```bash
git add src/screens/dates.ts src/screens/Setup.tsx src/screens/dates.test.ts src/screens/Setup.test.tsx
git commit -m "feat(screens): Setup for new trip and trip settings"
```

---

### Task 9: Main screen (header, map, sheet, list)

**Files:**
- Create: `src/screens/Main.tsx`
- Test: `src/screens/Main.test.tsx`

**Interfaces:**
- Consumes: `sortPlaces`, `dayNumber`, `currentDay`, `tripDayCount` (rules); `TripMap`; `Sheet`, `IconButton`, `Button`, `InstallHint`, icons; `Store`.
- Produces: `Main({ store, hidden?, tab, onTab, onOpenPlace, onToggle, onAdd, onRecap, onEditTrip })`. `hidden` sets `visibility: hidden` (overlay open; keeps the map alive).

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category } from '../model/types';
import { fakeStore } from '../test/fakeStore';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { Main } from './Main';

vi.mock('../map/TripMap', () => ({ TripMap: () => null }));

const trip = makeTrip({
  places: [
    makePlace({ id: 'a', name: 'Brandenburger Tor', createdAt: 1 }),
    makePlace({ id: 'b', name: 'Museumsinsel', createdAt: 2, reachedAt: at('2026-12-05', '10:00'), photoIds: ['x'] }),
    makePlace({ id: 'c', name: 'East Side Gallery', createdAt: 3, address: 'Mühlenstraße 3, 10243 Berlin' }),
    makePlace({ id: 'd', name: 'Reichstag', createdAt: 4, reachedAt: at('2026-12-06', '11:00'), photoIds: ['y', 'z'] }),
    makePlace({ id: 'e', name: 'Curry 36', category: 'eat', createdAt: 5 }),
  ],
});

function setup(tab: Category = 'visit') {
  const props = {
    store: fakeStore(trip), tab, onTab: vi.fn(), onOpenPlace: vi.fn(), onToggle: vi.fn(),
    onAdd: vi.fn(), onRecap: vi.fn(), onEditTrip: vi.fn(),
  };
  render(<Main {...props} />);
  return props;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-06T15:00:00'));
});
afterEach(() => vi.useRealTimers());

describe('Main', () => {
  it('shows the quest title and today', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'TripUs Berlin' })).toBeInTheDocument();
    expect(screen.getByText('Day 2 of 6')).toBeInTheDocument();
  });

  it('counts places per tab', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Visit (4)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Eat (1)' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('lists unreached in added order, then reached newest first', () => {
    setup();
    const names = screen.getAllByRole('button', { name: /^Mark as/ }).map(b => b.getAttribute('aria-label'));
    expect(names).toEqual([
      'Mark as reached: Brandenburger Tor',
      'Mark as reached: East Side Gallery',
      'Mark as not visited: Reichstag',
      'Mark as not visited: Museumsinsel',
    ]);
  });

  it('shows the address before and the day + photos after reaching', () => {
    setup();
    const rows = screen.getAllByRole('listitem');
    expect(within(rows[1]).getByText('Mühlenstraße 3, 10243 Berlin')).toBeInTheDocument();
    expect(within(rows[2]).getByText('Day 2 · 2 photos')).toBeInTheDocument();
    expect(within(rows[3]).getByText('Day 1 · 1 photo')).toBeInTheDocument();
  });

  it('ticks with the checkbox and opens with the row', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: 'Mark as reached: Brandenburger Tor' }));
    expect(props.onToggle).toHaveBeenCalledWith('a');
    await user.click(screen.getByRole('button', { name: /^Museumsinsel/ }));
    expect(props.onOpenPlace).toHaveBeenCalledWith('b');
  });

  it('switches tab, adds a place, opens recap and settings', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: 'Eat (1)' }));
    expect(props.onTab).toHaveBeenCalledWith('eat');
    await user.click(screen.getByRole('button', { name: '+ Add place' }));
    expect(props.onAdd).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Open recap' }));
    expect(props.onRecap).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Edit trip' }));
    expect(props.onEditTrip).toHaveBeenCalled();
  });

  it('shows the empty message on an empty tab', () => {
    const props = { store: fakeStore(makeTrip()), tab: 'eat' as const, onTab: vi.fn(), onOpenPlace: vi.fn(), onToggle: vi.fn(), onAdd: vi.fn(), onRecap: vi.fn(), onEditTrip: vi.fn() };
    render(<Main {...props} />);
    expect(screen.getByText('Nothing here yet. Add your first place.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/screens/Main.test.tsx`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `src/screens/Main.tsx`**

```tsx
import type { ReactNode } from 'react';
import { TripMap } from '../map/TripMap';
import { currentDay, dayNumber, sortPlaces, tripDayCount } from '../model/rules';
import type { Category, Place, Trip } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { BookIcon, CheckIcon, ChevronRightIcon, EatIcon, SlidersIcon, VisitIcon } from '../ui/icons';
import { InstallHint } from '../ui/InstallHint';
import { Sheet } from '../ui/Sheet';
import type { Store } from './types';

type Props = {
  store: Store;
  hidden?: boolean;
  tab: Category;
  onTab: (c: Category) => void;
  onOpenPlace: (id: string) => void;
  onToggle: (id: string) => void;
  onAdd: () => void;
  onRecap: () => void;
  onEditTrip: () => void;
};

export function Main({ store, hidden, tab, onTab, onOpenPlace, onToggle, onAdd, onRecap, onEditTrip }: Props) {
  const trip = store.trip!;
  const list = sortPlaces(trip.places.filter(p => p.category === tab));
  const count = (c: Category) => trip.places.filter(p => p.category === c).length;

  const tabs = (
    <div className="flex gap-2 px-5 pt-1">
      <TabButton active={tab === 'visit'} onClick={() => onTab('visit')}><VisitIcon width={18} height={18} />Visit ({count('visit')})</TabButton>
      <TabButton active={tab === 'eat'} onClick={() => onTab('eat')}><EatIcon width={18} height={18} />Eat ({count('eat')})</TabButton>
    </div>
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-cream" style={{ visibility: hidden ? 'hidden' : undefined }}>
      <TripMap trip={trip} onOpenPlace={onOpenPlace} className="absolute inset-0" />
      <header className="absolute inset-x-4 top-[max(1rem,env(safe-area-inset-top))] flex items-start justify-between gap-2">
        <div className="flex flex-col items-start gap-2">
          <h1 className="m-0 rounded-full bg-white px-4 py-2 font-display text-xl font-semibold shadow-card">TripUs {trip.destination}</h1>
          <p className="m-0 rounded-full bg-peach px-4 py-2 font-display text-[15px] font-semibold shadow-pop-peach">
            Day {currentDay(trip)} of {tripDayCount(trip)}
          </p>
        </div>
        <div className="flex gap-2">
          <IconButton label="Edit trip" onClick={onEditTrip}><SlidersIcon /></IconButton>
          <IconButton label="Open recap" onClick={onRecap}><BookIcon /></IconButton>
        </div>
      </header>
      <Sheet header={tabs}>
        <InstallHint />
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {list.map(p => <PlaceRow key={p.id} trip={trip} place={p} onToggle={onToggle} onOpen={onOpenPlace} />)}
        </ul>
        {list.length === 0 && <p className="my-3 text-center text-muted">Nothing here yet. Add your first place.</p>}
        <Button variant="secondary" onClick={onAdd} className="mt-1.5">+ Add place</Button>
      </Sheet>
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`flex h-10 items-center gap-1.5 rounded-full px-4 font-display text-base font-semibold ${active ? 'bg-peach text-ink' : 'bg-transparent text-muted'}`}>
      {children}
    </button>
  );
}

function PlaceRow({ trip, place, onToggle, onOpen }: { trip: Trip; place: Place; onToggle: (id: string) => void; onOpen: (id: string) => void }) {
  const reached = place.reachedAt != null;
  const n = place.photoIds.length;
  const sub = reached ? `Day ${dayNumber(trip, place.reachedAt!)} · ${n} ${n === 1 ? 'photo' : 'photos'}` : place.address;
  return (
    <li className="flex items-center gap-0.5 rounded-2xl bg-white py-1 pr-2.5 pl-1 shadow-card">
      <button type="button" aria-label={`${reached ? 'Mark as not visited' : 'Mark as reached'}: ${place.name}`}
        onClick={() => onToggle(place.id)} className="flex size-11 flex-none items-center justify-center">
        {reached
          ? <span className="flex size-[26px] items-center justify-center rounded-[9px] bg-blue text-white"><CheckIcon width={16} height={16} /></span>
          : <span className="size-[26px] rounded-[9px] border-[3px] border-check-off" />}
      </button>
      <button type="button" onClick={() => onOpen(place.id)}
        className="flex min-h-13 min-w-0 flex-1 flex-col justify-center gap-0.5 border-0 bg-transparent py-1.5 text-left text-ink">
        <span className="font-bold">{place.name}</span>
        <span className="truncate text-[13px] text-muted">{sub}</span>
      </button>
      <ChevronRightIcon width={18} height={18} className="flex-none text-[#8A94A0]" />
    </li>
  );
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/screens/Main.test.tsx`
Expected: 7 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/Main.tsx src/screens/Main.test.tsx
git commit -m "feat(screens): Main with map, tabs and place list"
```

---

### Task 10: Place card

**Files:**
- Create: `src/screens/PlaceCard.tsx`
- Test: `src/screens/PlaceCard.test.tsx`

**Interfaces:**
- Consumes: `mapsUrl`, `dayNumber` (rules); `MEMORY_MAX` (model types); `dateOfDay`; `Store`, `Toast`; `Button`, `IconButton`, `Page`, `Polaroid`, icons.
- Produces: `PlaceCard({ store, placeId, onBack, onToggle, toast })`. Calls `onBack()` if the place no longer exists.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mapsUrl } from '../model/rules';
import { fakeStore } from '../test/fakeStore';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { PlaceCard } from './PlaceCard';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));

const open = makePlace({ id: 'a', name: 'Curry 36', category: 'eat', note: 'Bring some cash.', address: 'Mehringdamm 36, 10961 Berlin' });
const done = makePlace({ id: 'b', name: 'Museumsinsel', reachedAt: at('2026-12-06', '11:00'), photoIds: ['p1', 'p2'], memory: 'Rain' });

function setup(placeId: string, over = {}) {
  const store = fakeStore(makeTrip({ places: [open, done] }), over);
  const props = { store, placeId, onBack: vi.fn(), onToggle: vi.fn(), toast: vi.fn() };
  render(<PlaceCard {...props} />);
  return props;
}

afterEach(() => vi.restoreAllMocks());

describe('PlaceCard', () => {
  it('shows name, note, address and a Google Maps link', () => {
    setup('a');
    expect(screen.getByRole('heading', { name: 'Curry 36' })).toBeInTheDocument();
    expect(screen.getByText('Place to eat')).toBeInTheDocument();
    expect(screen.getByText('Bring some cash.')).toBeInTheDocument();
    expect(screen.getByText('Mehringdamm 36, 10961 Berlin')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Open in Google Maps' });
    expect(link).toHaveAttribute('href', mapsUrl(open));
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('ticks an unreached place', async () => {
    const props = setup('a');
    expect(screen.getByText('Once you get here, you can write a short memory note.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Memory note')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: "We're here!" }));
    expect(props.onToggle).toHaveBeenCalledWith('a');
  });

  it('shows the reached day and unticks', async () => {
    const props = setup('b');
    expect(screen.getByText('Reached on Day 2')).toBeInTheDocument();
    expect(screen.getByText('Sun 6 Dec')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mark as not visited' }));
    expect(props.onToggle).toHaveBeenCalledWith('b');
  });

  it('shows photos and counts them', () => {
    setup('b');
    expect(screen.getAllByAltText('Photo at Museumsinsel')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: /Memories · 2/ })).toBeInTheDocument();
  });

  it('saves the memory note with a 200-character counter', async () => {
    const props = setup('b');
    const box = screen.getByLabelText('Memory note');
    expect(box).toHaveAttribute('maxLength', '200');
    expect(screen.getByText('4/200')).toBeInTheDocument();
    await userEvent.type(box, 'y walk');
    expect(screen.getByText('10/200')).toBeInTheDocument();
    expect(props.store.setMemory).toHaveBeenLastCalledWith('b', 'Rainy walk');
  });

  it('adds photos from the picker', async () => {
    const props = setup('a');
    const files = [new File(['1'], '1.jpg', { type: 'image/jpeg' }), new File(['2'], '2.jpg', { type: 'image/jpeg' })];
    await userEvent.upload(screen.getByLabelText('Add photos'), files);
    expect(props.store.addPhotos).toHaveBeenCalledWith('a', files);
  });

  it('shows an error when a photo fails to save', async () => {
    const props = setup('a', { addPhotos: vi.fn().mockRejectedValue(new Error('quota')) });
    await userEvent.upload(screen.getByLabelText('Add photos'), new File(['1'], '1.jpg', { type: 'image/jpeg' }));
    await waitFor(() => expect(props.toast).toHaveBeenCalledWith("Couldn't save that photo. Try again."));
  });

  it('warns before adding photos when storage is nearly full', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const props = setup('a', { storageWarning: true });
    await userEvent.upload(screen.getByLabelText('Add photos'), new File(['1'], '1.jpg', { type: 'image/jpeg' }));
    expect(window.confirm).toHaveBeenCalled();
    expect(props.store.addPhotos).not.toHaveBeenCalled();
  });

  it('removes the place after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const props = setup('a');
    await userEvent.click(screen.getByRole('button', { name: 'Remove place' }));
    await waitFor(() => expect(props.onBack).toHaveBeenCalled());
    expect(props.store.deletePlace).toHaveBeenCalledWith('a');
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/screens/PlaceCard.test.tsx`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `src/screens/PlaceCard.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { dayNumber, mapsUrl } from '../model/rules';
import { MEMORY_MAX } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { CameraIcon, CheckIcon, ChevronLeftIcon, ExternalIcon, LocationIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { Polaroid } from '../ui/Polaroid';
import { dateOfDay } from './dates';
import type { Store, Toast } from './types';

type Props = { store: Store; placeId: string; onBack: () => void; onToggle: (id: string) => void; toast: Toast };

export function PlaceCard({ store, placeId, onBack, onToggle, toast }: Props) {
  const trip = store.trip!;
  const place = trip.places.find(p => p.id === placeId);
  const [memory, setMemory] = useState(place?.memory ?? '');
  useEffect(() => { if (!place) onBack(); }, [place, onBack]);
  if (!place) return null;

  const reached = place.reachedAt != null;
  const day = reached ? dayNumber(trip, place.reachedAt!) : 0;
  const isVisit = place.category === 'visit';

  async function addPhotos(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    if (store.storageWarning && !window.confirm('Your phone is almost out of space. Add these photos anyway?')) return;
    try { await store.addPhotos(place!.id, files); }
    catch { toast("Couldn't save that photo. Try again."); }
  }

  function changeMemory(text: string) {
    const v = text.slice(0, MEMORY_MAX);
    setMemory(v);
    store.setMemory(place!.id, v).catch(() => toast("Couldn't save the note. Try again."));
  }

  async function remove() {
    if (!window.confirm(`Remove ${place!.name} and its photos?`)) return;
    try { await store.deletePlace(place!.id); onBack(); }
    catch { toast("Couldn't remove that place. Try again."); }
  }

  return (
    <Page>
      <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
      <div className="flex flex-col items-start gap-2">
        {isVisit
          ? <span className="rounded-full bg-visit-tint px-3 py-0.5 text-[13px] font-bold text-navy">Place to visit</span>
          : <span className="rounded-full bg-eat-tint px-3 py-0.5 text-[13px] font-bold text-eat-ink">Place to eat</span>}
        <h1 className="m-0 font-display text-3xl leading-tight font-semibold">{place.name}</h1>
      </div>
      {place.note && <p className="m-0 leading-normal">{place.note}</p>}
      <div className="flex items-start gap-2 text-[15px] text-muted">
        <LocationIcon className="flex-none" /><span>{place.address}</span>
      </div>
      <Button variant="maps" href={mapsUrl(place)}>Open in Google Maps <ExternalIcon width={18} height={18} /></Button>

      <div className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-card">
        {reached ? (
          <>
            <div className="flex items-center gap-3">
              <span className="flex size-9 flex-none items-center justify-center rounded-full bg-blue text-white"><CheckIcon /></span>
              <div className="flex-1">
                <div className="font-display text-lg font-semibold">Reached on Day {day}</div>
                <div className="text-[13px] text-muted">{dateOfDay(trip, day)}</div>
              </div>
            </div>
            <button type="button" onClick={() => onToggle(place.id)}
              className="min-h-11 self-start border-0 bg-transparent p-0 text-sm font-bold text-navy underline">Mark as not visited</button>
          </>
        ) : (
          <>
            <div className="text-[15px] text-muted">Not reached yet. Tap when the group gets here.</div>
            <Button className="h-13 text-[17px]" onClick={() => onToggle(place.id)}>We're here!</Button>
          </>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="m-0 font-display text-[22px] font-semibold">
          Memories <span className="text-[15px] font-medium text-muted">· {place.photoIds.length}</span>
        </h2>
        <div className="grid grid-cols-3 gap-3.5">
          {place.photoIds.map((id, i) => <Polaroid key={id} photoId={id} alt={`Photo at ${place.name}`} index={i} />)}
          <label className="relative flex h-[107px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-dash text-[13px] font-bold text-muted">
            <CameraIcon width={26} height={26} />
            Add photos
            <input type="file" accept="image/*" multiple aria-label="Add photos" className="absolute size-px opacity-0"
              onChange={e => addPhotos(e.currentTarget)} />
          </label>
        </div>
        {reached ? (
          <div className="flex flex-col gap-1.5">
            <label className="flex flex-col gap-1.5 text-sm font-bold">Memory note
              <textarea value={memory} maxLength={MEMORY_MAX} rows={3} onChange={e => changeMemory(e.target.value)}
                placeholder="What made this moment? A taste, a laugh, a view."
                className="resize-none rounded-[14px] border-2 border-line bg-white px-3.5 py-3 text-base leading-snug font-normal text-ink italic" />
            </label>
            <span className="self-end text-xs text-muted">{memory.length}/{MEMORY_MAX}</span>
          </div>
        ) : (
          <p className="m-0 text-sm text-muted">Once you get here, you can write a short memory note.</p>
        )}
      </section>

      <button type="button" onClick={remove}
        className="mt-4 min-h-11 self-center border-0 bg-transparent text-sm font-bold text-muted underline">Remove place</button>
    </Page>
  );
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/screens/PlaceCard.test.tsx`
Expected: 9 PASS.

- [ ] **Step 5: (Optional) Remove-place button**

The "Remove place" button and its test are not in the spec. To drop them: delete the `remove` function, the last `<button>` in Step 3, and the "removes the place after confirmation" test. Rerun `npx vitest run src/screens/PlaceCard.test.tsx` (8 PASS).

- [ ] **Step 6: Commit**

```bash
git add src/screens/PlaceCard.tsx src/screens/PlaceCard.test.tsx
git commit -m "feat(screens): place card with reached status, photos and memory note"
```

---

### Task 11: Add place

**Files:**
- Create: `src/screens/AddPlace.tsx`
- Test: `src/screens/AddPlace.test.tsx`

**Interfaces:**
- Consumes: `geocode(address, near)`; `PinPicker`; `Store`, `Toast`; `Button`, `IconButton`, `Page`, icons.
- Produces: `AddPlace({ store, defaultCategory, onDone: (place: Place) => void, onBack, toast })`. Two phases: form → "Is the pin right?" with a draggable pin → `store.addPlace(...)`.

- [ ] **Step 1: Write the failing test**

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { geocode } from '../geo/geocode';
import { fakeStore } from '../test/fakeStore';
import { makeTrip } from '../test/fixtures';
import { AddPlace } from './AddPlace';

vi.mock('../geo/geocode', () => ({ geocode: vi.fn() }));
vi.mock('../map/PinPicker', async () => {
  const { createElement } = await import('react');
  return {
    PinPicker: ({ value, onChange }: { value: { lat: number; lng: number }; onChange: (p: { lat: number; lng: number }) => void }) =>
      createElement('button', { type: 'button', onClick: () => onChange({ lat: 52.49, lng: 13.38 }) }, `pin ${value.lat},${value.lng}`),
  };
});

beforeEach(() => vi.mocked(geocode).mockReset());

function setup() {
  const store = fakeStore(makeTrip());
  const props = { store, defaultCategory: 'visit' as const, onDone: vi.fn(), onBack: vi.fn(), toast: vi.fn() };
  render(<AddPlace {...props} />);
  return props;
}

describe('AddPlace', () => {
  it('needs a name', async () => {
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(props.toast).toHaveBeenCalledWith('Give the place a name first.');
    expect(geocode).not.toHaveBeenCalled();
  });

  it('looks up the address near the destination, lets you drag, then saves', async () => {
    vi.mocked(geocode).mockResolvedValue({ lat: 52.4935, lng: 13.3878 });
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Place to eat' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Curry 36');
    await userEvent.type(screen.getByLabelText('Note'), 'Bring cash');
    await userEvent.type(screen.getByLabelText('Address'), 'Mehringdamm 36');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(geocode).toHaveBeenCalledWith('Mehringdamm 36', 'Berlin');
    expect(await screen.findByText('pin 52.4935,13.3878')).toBeInTheDocument();
    await userEvent.click(screen.getByText('pin 52.4935,13.3878'));
    await userEvent.click(screen.getByRole('button', { name: 'Save place' }));
    await waitFor(() => expect(props.onDone).toHaveBeenCalled());
    expect(props.store.addPlace).toHaveBeenCalledWith({
      category: 'eat', name: 'Curry 36', note: 'Bring cash', address: 'Mehringdamm 36', lat: 52.49, lng: 13.38,
    });
  });

  it('looks up the name when the address is empty', async () => {
    vi.mocked(geocode).mockResolvedValue({ lat: 52.5, lng: 13.4 });
    setup();
    await userEvent.type(screen.getByLabelText('Name'), 'Museumsinsel');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(geocode).toHaveBeenCalledWith('Museumsinsel', 'Berlin');
  });

  it('drops the pin on Home when the address is not found', async () => {
    vi.mocked(geocode).mockResolvedValue(null);
    setup();
    await userEvent.type(screen.getByLabelText('Name'), 'Hidden bar');
    await userEvent.type(screen.getByLabelText('Address'), 'Nowhere 1');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(await screen.findByText("Couldn't find that address — drag the pin to the right spot.")).toBeInTheDocument();
    expect(screen.getByText('pin 52.5291,13.4013')).toBeInTheDocument();
  });

  it('goes back to the form to change details', async () => {
    vi.mocked(geocode).mockResolvedValue({ lat: 52.5, lng: 13.4 });
    setup();
    await userEvent.type(screen.getByLabelText('Name'), 'Museumsinsel');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Change details' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Museumsinsel');
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/screens/AddPlace.test.tsx`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `src/screens/AddPlace.tsx`**

```tsx
import { useState } from 'react';
import { geocode } from '../geo/geocode';
import { PinPicker } from '../map/PinPicker';
import type { Category, LatLng, Place } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { ChevronLeftIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import type { Store, Toast } from './types';

type Props = { store: Store; defaultCategory: Category; onDone: (place: Place) => void; onBack: () => void; toast: Toast };

const INPUT = 'rounded-[14px] border-2 border-line bg-white px-3.5 text-base font-normal text-ink';
const LABEL = 'flex flex-col gap-1.5 text-sm font-bold';
const ON = 'bg-ink text-white';
const OFF = 'bg-white text-ink shadow-[inset_0_0_0_2px_#E6E1C4]';

export function AddPlace({ store, defaultCategory, onDone, onBack, toast }: Props) {
  const trip = store.trip!;
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [address, setAddress] = useState('');
  const [pin, setPin] = useState<LatLng | null>(null);
  const [missed, setMissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const homeSpot = { lat: trip.home.lat, lng: trip.home.lng };

  async function lookUp() {
    if (!name.trim()) { toast('Give the place a name first.'); return; }
    setBusy(true);
    try {
      const hit = await geocode(address.trim() || name.trim(), trip.destination);
      setMissed(!hit);
      setPin(hit ?? homeSpot);
    } catch {
      setMissed(true);
      setPin(homeSpot);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!pin) return;
    setBusy(true);
    try {
      const place = await store.addPlace({ category, name: name.trim(), note: note.trim(), address: address.trim(), lat: pin.lat, lng: pin.lng });
      onDone(place);
    } catch {
      toast("Couldn't save that. Try again.");
      setBusy(false);
    }
  }

  if (pin) {
    return (
      <Page>
        <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
        <h1 className="m-0 font-display text-3xl font-semibold">Is the pin right?</h1>
        <p className="m-0 text-sm text-muted">
          {missed ? "Couldn't find that address — drag the pin to the right spot." : "Drag the pin if it's a little off."}
        </p>
        <PinPicker value={pin} onChange={setPin} className="h-80 overflow-hidden rounded-3xl" />
        <Button onClick={save} disabled={busy}>Save place</Button>
        <button type="button" onClick={() => setPin(null)}
          className="min-h-11 self-center border-0 bg-transparent text-sm font-bold text-navy underline">Change details</button>
      </Page>
    );
  }

  return (
    <Page>
      <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
      <h1 className="m-0 font-display text-3xl font-semibold">Add a place</h1>
      <div className="grid grid-cols-2 gap-2.5">
        {(['visit', 'eat'] as const).map(c => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
            className={`h-12 rounded-full font-display text-base font-semibold ${category === c ? ON : OFF}`}>
            {c === 'visit' ? 'Place to visit' : 'Place to eat'}
          </button>
        ))}
      </div>
      <label className={LABEL}>Name
        <input className={`${INPUT} h-12`} value={name} placeholder="e.g. Tempelhofer Feld" onChange={e => setName(e.target.value)} />
      </label>
      <label className={LABEL}>Note
        <textarea className={`${INPUT} resize-none py-3`} rows={3} value={note} placeholder="Why go, what to order, when to arrive"
          onChange={e => setNote(e.target.value)} />
      </label>
      <label className={LABEL}>Address
        <input className={`${INPUT} h-12`} value={address} placeholder="Street, postcode, city" onChange={e => setAddress(e.target.value)} />
      </label>
      <p className="m-0 text-sm text-muted">We'll pin it on the map from the address. If it lands in the wrong spot, you can drag the pin.</p>
      <Button onClick={lookUp} disabled={busy}>Add to map</Button>
    </Page>
  );
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/screens/AddPlace.test.tsx`
Expected: 5 PASS.

- [ ] **Step 5: Commit**

```bash
git add src/screens/AddPlace.tsx src/screens/AddPlace.test.tsx
git commit -m "feat(screens): add place with address lookup and pin check"
```

---

### Task 12: Recap screen

**Files:**
- Create: `src/screens/recapDays.ts`, `src/screens/Recap.tsx`
- Test: `src/screens/recapDays.test.ts`, `src/screens/Recap.test.tsx`

**Interfaces:**
- Consumes: `dayNumber`, `reachedInOrder`, `tripDayCount` (rules); `dateOfDay`, `shortDate`; `shareRecap(trip)` from `src/recap/buildRecap.ts` (a closed share sheet resolves); `exportBackup(trip)`, `importBackup(file): Promise<Trip>` from `src/backup/backup.ts` (throws `Not a TripUs backup` on a bad file); `TripMap`; `Avatar`, `Button`, `IconButton`, `Page`, icons.
- Produces: `type RecapDay = { day: number; date: string; places: (Place & { stop: number })[] }`; `recapDays(trip): RecapDay[]` (days ascending, places in reached order, `stop` numbered across the trip; master's `buildRecap` may import it); `Recap({ store, onBack, toast, onImported? = () => location.reload() })`.

- [ ] **Step 1: Write the failing tests**

`src/screens/recapDays.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { recapDays } from './recapDays';

describe('recapDays', () => {
  it('groups reached places by day in reached order with stop numbers', () => {
    const trip = makeTrip({
      places: [
        makePlace({ id: 'late', name: 'Reichstag', reachedAt: at('2026-12-06', '18:00') }),
        makePlace({ id: 'first', name: 'Tor', reachedAt: at('2026-12-05', '10:00') }),
        makePlace({ id: 'never', name: 'Curry 36' }),
        makePlace({ id: 'early', name: 'Museumsinsel', reachedAt: at('2026-12-06', '09:00') }),
      ],
    });
    const days = recapDays(trip);
    expect(days.map(d => [d.day, d.date])).toEqual([[1, 'Sat 5 Dec'], [2, 'Sun 6 Dec']]);
    expect(days[1].places.map(p => [p.id, p.stop])).toEqual([['early', 2], ['late', 3]]);
    expect(days[0].places.map(p => [p.id, p.stop])).toEqual([['first', 1]]);
  });

  it('is empty with no reached places', () => {
    expect(recapDays(makeTrip({ places: [makePlace({ id: 'a', name: 'A' })] }))).toEqual([]);
  });
});
```

`src/screens/Recap.test.tsx`:

```tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportBackup, importBackup } from '../backup/backup';
import { shareRecap } from '../recap/buildRecap';
import { fakeStore } from '../test/fakeStore';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { Recap } from './Recap';

vi.mock('../map/TripMap', () => ({ TripMap: () => null }));
vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));
vi.mock('../recap/buildRecap', () => ({ shareRecap: vi.fn(async () => {}) }));
vi.mock('../backup/backup', () => ({ exportBackup: vi.fn(async () => {}), importBackup: vi.fn(async () => ({})) }));

const trip = makeTrip({
  places: [
    makePlace({ id: 'a', name: 'Brandenburger Tor', reachedAt: at('2026-12-05', '10:00'), memory: 'Sunset was unreal', photoIds: ['p1'] }),
    makePlace({ id: 'b', name: 'Curry 36', category: 'eat', reachedAt: at('2026-12-06', '13:00') }),
    makePlace({ id: 'c', name: 'Museumsinsel' }),
  ],
});

function setup(t = trip) {
  const props = { store: fakeStore(t), onBack: vi.fn(), toast: vi.fn(), onImported: vi.fn() };
  render(<Recap {...props} />);
  return props;
}

afterEach(() => vi.clearAllMocks());

describe('Recap', () => {
  it('shows the trip summary, players and days', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'TripUs Berlin' })).toBeInTheDocument();
    expect(screen.getByText('5 Dec – 10 Dec · 6 days · 2 stops')).toBeInTheDocument();
    expect(screen.getByText('Alex')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Day 1 · Sat 5 Dec/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Day 2 · Sun 6 Dec/ })).toBeInTheDocument();
    expect(screen.getByText('“Sunset was unreal”')).toBeInTheDocument();
    expect(screen.getByAltText('Photo at Brandenburger Tor')).toHaveAttribute('src', 'blob:p1');
    expect(screen.queryByText('Museumsinsel')).toBeNull();
  });

  it('says so when nothing is reached yet', () => {
    setup(makeTrip());
    expect(screen.getByText('No stops yet. Tick a place on the map to start your trail.')).toBeInTheDocument();
  });

  it('shares the recap and exports a backup', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Share recap' }));
    expect(shareRecap).toHaveBeenCalledWith(trip);
    await userEvent.click(screen.getByRole('button', { name: 'Export backup' }));
    expect(exportBackup).toHaveBeenCalledWith(trip);
  });

  it('says so when the recap cannot be built', async () => {
    vi.mocked(shareRecap).mockRejectedValueOnce(new Error('quota'));
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Share recap' }));
    await waitFor(() => expect(props.toast).toHaveBeenCalledWith("Couldn't create the recap. Try again."));
  });

  it('imports a backup after confirmation, then reloads', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const props = setup();
    const file = new File(['{}'], 'backup.json', { type: 'application/json' });
    await userEvent.upload(screen.getByLabelText('Import backup'), file);
    await waitFor(() => expect(props.onImported).toHaveBeenCalled());
    expect(importBackup).toHaveBeenCalledWith(file);
  });

  it('keeps the trip when the import is cancelled or invalid', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const props = setup();
    const file = new File(['x'], 'bad.json');
    await userEvent.upload(screen.getByLabelText('Import backup'), file);
    expect(importBackup).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    vi.mocked(importBackup).mockRejectedValueOnce(new Error('Not a TripUs backup'));
    await userEvent.upload(screen.getByLabelText('Import backup'), file);
    await waitFor(() => expect(props.toast).toHaveBeenCalledWith('Not a TripUs backup'));
    expect(props.onImported).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/screens/recapDays.test.ts src/screens/Recap.test.tsx`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `src/screens/recapDays.ts`**

```ts
import { dayNumber, reachedInOrder } from '../model/rules';
import type { Place, Trip } from '../model/types';
import { dateOfDay } from './dates';

export type RecapDay = { day: number; date: string; places: (Place & { stop: number })[] };

export function recapDays(trip: Trip): RecapDay[] {
  const reached = reachedInOrder(trip.places);
  const days: RecapDay[] = [];
  reached.forEach((p, i) => {
    const day = dayNumber(trip, p.reachedAt!);
    let group = days.find(d => d.day === day);
    if (!group) {
      group = { day, date: dateOfDay(trip, day), places: [] };
      days.push(group);
    }
    group.places.push({ ...p, stop: i + 1 });
  });
  return days.sort((a, b) => a.day - b.day);
}
```

- [ ] **Step 4: Implement `src/screens/Recap.tsx`**

```tsx
import { exportBackup, importBackup } from '../backup/backup';
import { TripMap } from '../map/TripMap';
import { tripDayCount } from '../model/rules';
import { shareRecap } from '../recap/buildRecap';
import { usePhotoUrl } from '../store/usePhotoUrl';
import { Avatar } from '../ui/Avatar';
import { Button, IconButton } from '../ui/Button';
import { ChevronLeftIcon, ShareIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { shortDate } from './dates';
import { recapDays } from './recapDays';
import type { Store, Toast } from './types';

type Props = { store: Store; onBack: () => void; toast: Toast; onImported?: () => void };

export function Recap({ store, onBack, toast, onImported = () => window.location.reload() }: Props) {
  const trip = store.trip!;
  const days = recapDays(trip);
  const stops = days.reduce((n, d) => n + d.places.length, 0);

  async function share() {
    try { await shareRecap(trip); }
    catch { toast("Couldn't create the recap. Try again."); } // a closed share sheet resolves, not rejects
  }

  async function backup() {
    try { await exportBackup(trip); }
    catch { toast("Couldn't export the backup. Try again."); }
  }

  async function restore(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!window.confirm('Replace the current trip with this backup? The current trip will be lost.')) return;
    try {
      await importBackup(file); // resolves to the imported Trip, already saved; reload picks it up
      onImported();
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : "That file isn't a TripUs backup.");
    }
  }

  return (
    <Page>
      <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 font-display text-[32px] font-semibold">TripUs {trip.destination}</h1>
        <div className="text-[15px] text-muted">
          {shortDate(trip.startDate)} – {shortDate(trip.endDate)} · {tripDayCount(trip)} days · {stops} stops
        </div>
      </div>
      <div className="flex flex-wrap gap-3.5">
        {trip.players.map(p => (
          <div key={p.id} className="flex w-[60px] flex-col items-center gap-1.5">
            <Avatar player={p} />
            <span className="max-w-[60px] truncate text-[13px] font-bold">{p.name}</span>
          </div>
        ))}
      </div>
      <TripMap trip={trip} interactive={false} fitPadding={40} className="h-80 flex-none overflow-hidden rounded-3xl" />

      {stops === 0 && (
        <p className="m-0 rounded-2xl bg-white p-4 text-muted shadow-card">No stops yet. Tick a place on the map to start your trail.</p>
      )}
      {days.map(d => (
        <section key={d.day} className="flex flex-col gap-2.5">
          <h2 className="m-0 font-display text-xl font-semibold">
            Day {d.day} <span className="text-sm font-medium text-muted">· {d.date}</span>
          </h2>
          {d.places.map(p => (
            <div key={p.id} className="flex flex-col gap-2.5 rounded-2xl bg-white px-3.5 py-3 shadow-card">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 flex-none items-center justify-center rounded-full bg-peach font-display text-sm font-semibold">{p.stop}</span>
                <span className="flex-1 font-bold">{p.name}</span>
                <span className="text-[13px] text-muted">{p.photoIds.length} photos</span>
              </div>
              {p.memory.trim() && <p className="m-0 pl-[38px] text-[15px] leading-snug italic">“{p.memory}”</p>}
              {p.photoIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {p.photoIds.map(id => <Thumb key={id} photoId={id} alt={`Photo at ${p.name}`} />)}
                </div>
              )}
            </div>
          ))}
        </section>
      ))}

      <Button onClick={share}><ShareIcon />Share recap</Button>
      <Button variant="secondary" onClick={backup}>Export backup</Button>
      <label className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full border-2 border-line bg-white font-display font-semibold text-ink shadow-pop-line">
        Import backup
        <input type="file" accept="application/json,.json" aria-label="Import backup" className="absolute size-px opacity-0"
          onChange={e => restore(e.currentTarget)} />
      </label>
    </Page>
  );
}

function Thumb({ photoId, alt }: { photoId: string; alt: string }) {
  const url = usePhotoUrl(photoId);
  if (!url) return null;
  return <img src={url} alt={alt} className="size-16 rounded-lg border-[3px] border-white object-cover shadow-[0_2px_6px_rgba(13,43,69,0.2)]" />;
}
```

- [ ] **Step 5: Run tests**

Run: `npx vitest run src/screens/recapDays.test.ts src/screens/Recap.test.tsx`
Expected: 8 PASS.

- [ ] **Step 6: Commit**

```bash
git add src/screens/recapDays.ts src/screens/Recap.tsx src/screens/recapDays.test.ts src/screens/Recap.test.tsx
git commit -m "feat(screens): in-app recap with share, export and import"
```

---

### Task 13: App routing and the tick flow

**Files:**
- Replace: `src/App.tsx` (master Task 1's placeholder) and `src/App.test.tsx` (master Task 1's smoke test, which no longer applies once `App` calls `useTrip()`)
- Do not touch `src/main.tsx`: master Task 5 already wraps `<App/>` in `TripProvider`; `App` must not add a second one.
- Test: `src/App.test.tsx`

**Interfaces:**
- Consumes: `useTrip()`; all screens; `Toast`.
- Produces: default export `App`. Screen state `{ name: 'main' | 'setup' | 'add' | 'recap' } | { name: 'place'; id }`. Ticking: switch to Main, call `toggleReached`, then open the place card 1100 ms later (time for the token to travel). Unticking: toast "‹name› unticked. The group steps back."

- [ ] **Step 1: Write the failing test**

```tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useTrip } from './store/useTrip';
import { fakeStore } from './test/fakeStore';
import { at, makePlace, makeTrip } from './test/fixtures';

vi.mock('./store/useTrip', () => ({ useTrip: vi.fn() }));
vi.mock('./store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));
vi.mock('./map/TripMap', () => ({ TripMap: () => null }));

const trip = makeTrip({
  places: [
    makePlace({ id: 'a', name: 'Brandenburger Tor' }),
    makePlace({ id: 'b', name: 'Museumsinsel', reachedAt: at('2026-12-05', '10:00') }),
  ],
});

afterEach(() => vi.useRealTimers());

describe('App', () => {
  it('shows a splash until storage is ready', () => {
    vi.mocked(useTrip).mockReturnValue({ ...fakeStore(null), ready: false });
    render(<App />);
    expect(screen.getByText('TripUs')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start the quest' })).toBeNull();
  });

  it('starts on Setup when there is no trip', () => {
    vi.mocked(useTrip).mockReturnValue(fakeStore(null));
    render(<App />);
    expect(screen.getByRole('button', { name: 'Start the quest' })).toBeInTheDocument();
  });

  it('ticks a place, then opens its card after the token moves', async () => {
    vi.useFakeTimers();
    const store = fakeStore(trip);
    vi.mocked(useTrip).mockReturnValue(store);
    render(<App />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Mark as reached: Brandenburger Tor' })); });
    expect(store.toggleReached).toHaveBeenCalledWith('a');
    expect(screen.queryByRole('heading', { name: 'Brandenburger Tor' })).toBeNull();
    act(() => vi.advanceTimersByTime(1100));
    expect(screen.getByRole('heading', { name: 'Brandenburger Tor' })).toBeInTheDocument();
  });

  it('unticks with a toast and stays on the map', async () => {
    const store = fakeStore(trip);
    vi.mocked(useTrip).mockReturnValue(store);
    render(<App />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Mark as not visited: Museumsinsel' })); });
    expect(store.toggleReached).toHaveBeenCalledWith('b');
    expect(screen.getByRole('status')).toHaveTextContent('Museumsinsel unticked. The group steps back.');
  });

  it('opens a place card and returns to the map', () => {
    vi.mocked(useTrip).mockReturnValue(fakeStore(trip));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Brandenburger Tor/ }));
    expect(screen.getByRole('heading', { name: 'Brandenburger Tor' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    expect(screen.getByRole('heading', { name: 'TripUs Berlin' })).toBeInTheDocument();
  });

  it('opens trip settings and the recap', () => {
    vi.mocked(useTrip).mockReturnValue(fakeStore(trip));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit trip' }));
    expect(screen.getByRole('heading', { name: 'Trip settings' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open recap' }));
    expect(screen.getByRole('button', { name: 'Share recap' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/App.test.tsx`
Expected: FAIL (module missing, or the scaffold placeholder lacks these screens).

- [ ] **Step 3: Implement `src/App.tsx`**

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Category, Place } from './model/types';
import { AddPlace } from './screens/AddPlace';
import { Main } from './screens/Main';
import { PlaceCard } from './screens/PlaceCard';
import { Recap } from './screens/Recap';
import { Setup } from './screens/Setup';
import { useTrip } from './store/useTrip';
import { Toast } from './ui/Toast';

type Screen = { name: 'main' | 'setup' | 'add' | 'recap' } | { name: 'place'; id: string };

export default function App() {
  const store = useTrip();
  const [screen, setScreen] = useState<Screen>({ name: 'main' });
  const [tab, setTab] = useState<Category>('visit');
  const [message, setMessage] = useState('');
  const openTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(openTimer.current), []);
  const clearToast = useCallback(() => setMessage(''), []);
  const toMain = useCallback(() => setScreen({ name: 'main' }), []);
  const toast = <Toast message={message} onDone={clearToast} />;

  if (!store.ready) {
    return <div className="grid h-dvh place-items-center font-hand text-5xl text-navy">TripUs</div>;
  }
  const trip = store.trip;
  if (!trip) return <><Setup store={store} toast={setMessage} onDone={toMain} />{toast}</>;

  async function toggle(id: string) {
    const before = trip!.places.find(p => p.id === id);
    if (!before) return;
    window.clearTimeout(openTimer.current);
    setScreen({ name: 'main' }); // show the map first so the token move is visible
    try {
      await store.toggleReached(id);
    } catch {
      setMessage("Couldn't save that. Try again.");
      return;
    }
    if (before.reachedAt != null) {
      setMessage(`${before.name} unticked. The group steps back.`);
      return;
    }
    openTimer.current = window.setTimeout(() => setScreen({ name: 'place', id }), 1100);
  }

  function placeAdded(place: Place) {
    setTab(place.category);
    setScreen({ name: 'main' });
    setMessage(`${place.name} is on the map.`);
  }

  let overlay = null;
  if (screen.name === 'place') {
    overlay = <PlaceCard key={screen.id} store={store} placeId={screen.id} onBack={toMain} onToggle={toggle} toast={setMessage} />;
  } else if (screen.name === 'add') {
    overlay = <AddPlace store={store} defaultCategory={tab} onDone={placeAdded} onBack={toMain} toast={setMessage} />;
  } else if (screen.name === 'recap') {
    overlay = <Recap store={store} onBack={toMain} toast={setMessage} />;
  } else if (screen.name === 'setup') {
    overlay = <Setup store={store} toast={setMessage} onDone={toMain} onBack={toMain} />;
  }

  return (
    <>
      <Main
        store={store}
        hidden={overlay != null}
        tab={tab}
        onTab={setTab}
        onOpenPlace={id => setScreen({ name: 'place', id })}
        onToggle={toggle}
        onAdd={() => setScreen({ name: 'add' })}
        onRecap={() => setScreen({ name: 'recap' })}
        onEditTrip={() => setScreen({ name: 'setup' })}
      />
      {overlay}
      {toast}
    </>
  );
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/App.test.tsx`
Expected: 6 PASS.

- [ ] **Step 5: Run the whole suite, types and build**

Run: `npx vitest run && npx tsc -b && npx vite build`
Expected: all tests PASS, no type errors, build exits 0.

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/App.test.tsx
git commit -m "feat(app): screen routing and tick-then-open flow"
```

---

### Task 14: Browser and phone check

**Files:** none changed unless a step fails.

- [ ] **Step 1: Start the dev server** — run `npm run dev` and open the printed URL at 390×844 (phone emulation).
- [ ] **Step 2: New trip** — Berlin, 5–10 Dec 2026, Home "Torstraße 1, 10119 Berlin", players Alex + Sam with one photo. Expected: Main shows "TripUs Berlin", "Day 1 of 6" (before the trip), the cream map, the Home pin and the token with both faces.
- [ ] **Step 3: Places** — add "Curry 36" (Eat, "Mehringdamm 36, 10961 Berlin") and "Museumsinsel" (Visit). Expected: pin check screen, drag works, toast "Curry 36 is on the map.", Eat tab selected, grey pins.
- [ ] **Step 4: Tick** — tick Museumsinsel in the list. Expected: token glides from Home in about 1 s, dotted Orange trail appears, pin turns Blue, card opens with "Reached on Day 1". Add two photos; write a memory note; counter reads `n/200`.
- [ ] **Step 5: Untick** — tap "Mark as not visited". Expected: back on map, toast, token returns to Home, trail gone.
- [ ] **Step 6: Sheet** — drag the handle up and down; tap it. Expected: snaps between peek, half and full.
- [ ] **Step 7: Recap** — open it. Expected: summary line, faces, map with trail, day groups, Share / Export / Import buttons call the master modules.
- [ ] **Step 8: Contrast spot-check** — in DevTools, check Ink on Orange (≥ 4.5:1), white on Blue (≥ 4.5:1), muted `#4A5D70` on `#FAFAEE` (≥ 4.5:1).
- [ ] **Step 9: iPhone** — repeat Steps 2–7 on the user's iPhone from the hosted HTTPS build, installed to the Home Screen (part of the spec's manual walk-through).
