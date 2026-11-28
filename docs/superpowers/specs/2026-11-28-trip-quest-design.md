# Trip Quest — design

Date: 2026-11-28 · First trip: Berlin, next week

A game-style travel itinerary for a group. The group plans places to visit and to eat & drink, a token with everyone's faces moves across a storybook map as places are reached, and photos are attached to each place. At the end, a recap page tells the trip day by day.

## Decisions

| # | Decision | Why |
|---|----------|-----|
| 1 | One device runs the trip; a recap is shared at the end | No accounts or sync; ready before the trip |
| 2 | The whole group moves together (one token) | Group travels together; one tap per place |
| 3 | Map is real Berlin geography, styled as a storybook | Game feel, and the trail matches where you really went |
| 4 | Places live in one pool; ticking stamps the day | No day-by-day planning, recap still reads by day |
| 5 | Address → pin via OpenStreetMap lookup, drag to fix | Free, no key |
| 6 | Installable web app, all data on the phone, no server | Only approach done before the trip |
| 7 | Visual style: Cozy Storybook | Chosen from three directions |
| 8 | Recap is a self-contained HTML file; a link is a manual upload | No server; one-tap link deferred |

## Out of scope

Multi-device sync, accounts, per-player movement, time slots or reordering within a day, place search/autocomplete, a one-tap hosted recap link, native app.

## Screens

1. **New trip** — destination, start and end dates, Home base address, players (name + profile photo from camera roll or selfie; each gets a ring colour). Button: "Start the quest ▶". Prompts to add the app to the home screen.
2. **Main** — map on top, header "✦ Berlin Quest · Day 2 of 6". Pull-up sheet below with tabs 🏛️ Visit (n) and 🍽️ Eat & Drink (n).
   - Day chips under the tabs: All · Day 1 … Day N. Default: All before the trip, today during it. Tapping "Day 2 of 6" jumps to today.
   - A chosen day lists its own places, then the "Any day" ones under a heading; places planned for other days are hidden. On the map those pins fade and the view fits Home plus that day's places.
   - Row: checkbox, name, then the address (not reached; "Day 3 · address" in All when planned) or "Day 2 · 📸 4" (reached).
   - Order: unreached first, in the order added; reached below, newest first.
   - Tap a row or a map pin → place card. "+ Add place" opens the add form (category, name, note, address, day — preset to the chosen day, else "Any day").
   - Sheet drags between peek, half and full.
   - Link to Recap.
3. **Place card** — name, note, address, "Open in Google Maps ↗", reached status with day ("Planned for" day picker while not reached), photo grid with "+📷" (multi-select from camera roll), and a memory note (up to 200 characters) once the place is reached. Ticking a place moves the token, stamps the day and opens this card.
4. **Recap** — trail map, player faces, places grouped by day with their memory notes and photos. Buttons: "Create recap", "Export backup", "Import backup".

Editing: a place's name, note, address and pin can be edited and the place deleted from its card. Players can be edited from a trip settings screen.

## Visual style — Cozy Storybook

- Palette (coolors.co/7e6c6c-f87575-ffa9a3-b9e6ff-5c95ff): Coral `#F87575` (primary buttons with Ink text, shadow `#D95A5A`; trail), Sky `#B9E6FF` (active tab, day badge; shadow `#86C3E6`), Pink `#FFA9A3` (avatar fallback), Taupe `#7E6C6C` (title, links, district labels, Google Maps button with white text; shadow `#5E5050`), Blue `#5C95FF` (Visit pins). Blue is too light for white text (2.9:1), so the active day chip, reached checks and Visit chip text use deep Blue `#2A62CC`.
- Derived: Ink `#2E2626` (body text), background white `#FFFFFF`, map land `#FBF6F5` (near-neutral; tinted surfaces shift the whole look), secondary text `#6B5E5E`, card shadow and borders `#EFE4E3`, map parks `#FFE8E6`, map water `#CFEDFF`, Eat pins `#E05656` (Coral is too light for icons on white), Eat chip text `#B83A3A` on `#FFE6E4`, Visit chip tint `#E8F0FF`. Player ring colours cycle Coral, Blue, Taupe, Pink.
- White text on Orange fails contrast (2.8:1), so primary buttons use Ink text (5:1).
- Fonts: Fredoka 500/600 for headings and buttons, Nunito 400/700 for body.
- Parts: pill buttons with a 4px solid drop shadow; white list cards, radius 16px, 3px bottom shadow; round avatars with a 3px ring in the player's colour; the group token is a pill of overlapping avatars; photos as white-bordered polaroids tilted ±3–4°.
- Map: land `#FBF6F5`, roads white, water `#CFEDFF`, parks `#FFE8E6`; place pins are category icons, greyed out until reached; trail is a dotted Coral line through reached places in reached order, starting at Home.
- All text and icon colours must pass WCAG AA contrast.

## Architecture

- **Stack:** React + Vite + Tailwind (style tile → Tailwind theme). Installable web app via a service worker so the app shell opens without signal.
- **Map:** MapLibre GL with OpenFreeMap vector tiles and a custom style JSON for the storybook colours. Viewed tiles are cached for offline use.
- **Storage:** IndexedDB on the device. `navigator.storage.persist()` requested at setup.
- **Hosting:** static files on GitHub Pages or Netlify over HTTPS. No trip data is sent there.

### Data model

```
Trip    { id, destination, startDate, endDate,
          home: { address, lat, lng },
          players: [ { id, name, color, avatarPhotoId } ],
          places:  [ { id, category: 'visit'|'eat', name, note, address, lat, lng,
                       createdAt, reachedAt?, plannedDay?, memory, photoIds: [] } ] }
Photo   { id, blob, addedAt }
```

One trip at a time. Photos are stored separately from the trip record as Blobs.

### Rules

- **Token position:** the place with the latest `reachedAt`; Home if none. Unticking clears `reachedAt`, so the token returns to the previous place.
- **Day number:** `(date of reachedAt − startDate) + 1`, using local calendar dates. The header shows today's day number, clamped to the trip range.
- **Planned day:** optional 1-based trip day. Unset, or outside the trip after its dates change, means "Any day". A reached place belongs to the day it was reached. The recap still groups by the day a place was reached.
- **List order:** unreached by `createdAt` ascending, then reached by `reachedAt` descending.
- **Google Maps link:** `https://www.google.com/maps/search/?api=1&query=<encodeURIComponent(name + ", " + address)>`, opened in a new tab (hands off to the Google Maps app when installed).
- **Address lookup:** Nominatim search on save, at most 1 request per second, biased to the trip destination. On no result or no signal, the pin drops at the map centre and the user drags it.
- **Photos:** resized on add to max 1600px long edge, JPEG quality ~0.8. Avatars resized to 256px.

### Recap file

"Create recap" builds one self-contained HTML file: inline CSS, the trail drawn as a static SVG from place coordinates (no live map tiles, so it works offline), player avatars, places grouped by day, photos re-encoded to max 1000px and inlined as data URLs. Shared through the phone's share sheet (Web Share API with file), with a download as fallback. Turning it into a link is a manual upload after the trip.

### Backup

"Export backup" writes one JSON file with the trip and all photos as base64, plus a `version` field. "Import backup" validates the version and shape, then replaces the current trip after confirmation.

## Error handling

- Address not found or offline → pin at map centre, message "Couldn't find that address — drag the pin to the right spot."
- Storage nearly full (`navigator.storage.estimate()` above 90% of quota) → warning before adding photos.
- Photo save fails → the photo is not shown as saved and an error is shown; nothing else is lost.
- Import of an invalid file → rejected with a message; current trip untouched.
- Not installed to home screen (iOS) → reminder banner on the main screen until installed or dismissed.

## Testing

- Unit tests (Vitest) for: token position, day number (including dates around midnight and outside the trip), list order, Google Maps URL encoding, backup export → import round-trip.
- Manual walk-through on the user's iPhone before the trip: create trip with 2 players and photos, add one Visit and one Eat place, tick one, add a photo, untick and re-tick, create a recap, export and import a backup.
