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

Multi-device sync, accounts, per-player movement, time slots or reordering within a day, a one-tap hosted recap link, native app.

## Screens

1. **New trip** — destination, start and end dates, Home base address, players (name + profile photo from camera roll or selfie; each gets a ring colour). Button: "Start the quest ▶". Prompts to add the app to the home screen.
2. **Main** — map on top, header "✦ Berlin Quest · Day 2 of 6". Pull-up sheet below with tabs 🏛️ Visit (n) and 🍽️ Eat & Drink (n).
   - Day chips under the tabs: All · Day 1 … Day N. Default: All before the trip, today during it. Tapping "Day 2 of 6" jumps to today.
   - A chosen day lists its own places, then the "Any day" ones under a heading; places planned for other days are hidden. The map shows only that day's own places (other days and "Any day" places are hidden) and fits Home plus those places.
   - Row: checkbox, name, then the address (not reached; "Day 3 · address" in All when planned) or "Day 2 · 📸 4" (reached).
   - Order: unreached first, in the order added; reached below, newest first.
   - Tap a row or a map pin → place card. "+ Add place" opens the add form (category, name, note, address, day — preset to the chosen day, else "Any day").
   - Sheet drags between peek, half and full.
   - Link to Recap.
3. **Place card** — name, note, address, "Open in Google Maps ↗", reached status with day ("Planned for" day picker while not reached), photo grid with "+📷" (multi-select from camera roll) and a × on each photo that deletes it after "Delete this photo?", and a memory note (up to 200 characters) once the place is reached. Ticking a place moves the token, stamps the day and opens this card.
4. **Itinerary** — opened from a list icon in the map header. One section per trip day ("Day 1 · Sat 5 Dec", "Today" tag during the trip), then "Any day". Each place shows its category icon, name, full note, address, and a day picker (reached places show "Reached"; they sit on the day they were reached). Visits and food mix in the order added, unless rearranged by dragging. An empty day offers "+ Add place" with that day preset. Opening a place or adding one returns to the Itinerary.
   - **Drag to plan:** each unreached card has a grip handle. Drag it within a day to reorder, or onto another day or "Any day" to move it (an empty day shows "Drop here" while dragging). Keyboard dragging works on the handle (Space, arrows, Space). Reached places have no handle; they stay on the day they were reached. Changing a day with the day picker or "+ Day N" puts the place at the end of the new day. The map sheet lists follow the same order.
   - **Nearby on your list:** under each day that has places (in the Itinerary, and on the map sheet when a day is chosen), up to 3 unreached "Any day" places within 1.5 km (straight line) of a place on that day, closest first, each with "650 m from Reichstag" and a "+ Day N" button that plans it for that day. The map sheet only suggests places of the open tab.
5. **Recap** — trail map, player faces, places grouped by day with their memory notes and photos. Buttons: "Create recap", "Export backup", "Import backup".

Editing: the pencil on a place's card opens the Add place form filled in ("Edit place"): category, name, note, address, day, then the pin. The pin stays where it was unless the address changes. "Save changes" returns to the card. The place can be deleted from its card. Players can be edited from a trip settings screen.

## Visual style — Cozy Storybook

- Palette (coolors.co/1e1e24-92140c-fff8f0-ffcf99-111d4a): Crimson `#92140C` (primary buttons with white text, shadow `#5E0C07`; trail; Eat pins), Peach `#FFCF99` (active tab, day badge, avatar fallback; shadow `#E0A866`), Navy `#111D4A` (title, links, district labels, Google Maps button with white text, Visit pins, reached checks, active day chip; shadow `#070D24`), Ink `#1E1E24` (body text), Warm white `#FFF8F0` (map land).
- Derived: background white `#FFFFFF`, secondary text `#5A5A66`, card shadow and borders `#EEE6DC`, map parks `#FFE9D1`, map water `#D3D8E6`, Eat chip `#92140C` on `#F8E0DE`, Visit chip Navy on `#E1E4EE`. Keep large surfaces neutral: yellow-tinted surfaces read green. Player ring colours cycle Crimson, Navy, Peach, Ink.
- White text on Orange fails contrast (2.8:1), so primary buttons use Ink text (5:1).
- Fonts: Fredoka 500/600 for headings and buttons, Nunito 400/700 for body.
- Parts: pill buttons with a 4px solid drop shadow; white list cards, radius 16px, 3px bottom shadow; round avatars with a 3px ring in the player's colour; the group token is a pill of overlapping avatars; photos as white-bordered polaroids tilted ±3–4°.
- Map: land `#FFF8F0`, roads white, water `#D3D8E6`, parks `#FFE9D1`; place pins are category icons with the place name in a small label underneath (cut with … when long), greyed out until reached; trail is a dotted Crimson line through reached places in reached order, starting at Home.
- Themes: Trip settings has a Theme row, "Classic" (the palette above) or "Christmas": berry `#B3261E` (shadow `#7E1A15`), gold `#F2C14E` (fill behind ink only, shadow `#C99A2E`), pine `#1F5A3D` (shadow `#123826`), snow `#FFFBF5` background, map land `#F4F1EA`, parks `#DDE8D8`, water `#D3E0EA`, lines `#EDE6D8`, Eat chip `#8C1D17` on `#F8DEDB`, Visit tint `#DDE9E1`. Applies immediately, including the map and the browser bar colour; saved on the phone (localStorage `tripus-theme`), not in the trip or backup. The trail stays red. Player rings and the shared recap file keep their Classic colours.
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
- **Order:** optional position within its day, saved when cards are dragged; places without one follow, in the order added.
- **List order:** unreached by `createdAt` ascending, then reached by `reachedAt` descending.
- **Google Maps link:** `https://www.google.com/maps/search/?api=1&query=<encodeURIComponent(name + ", " + address)>`, opened in a new tab (hands off to the Google Maps app when installed).
- **Place search:** typing 3+ letters in Name shows up to 5 suggestions from Photon (photon.komoot.io, OpenStreetMap data, allows search-as-you-type), biased to Home, after a 300 ms pause. Picking one fills name and address and uses its coordinates; editing the address afterwards drops them. Offline or no results shows no list.
- **Address lookup:** when nothing was picked, Nominatim search on "Add to map", at most 1 request per second, biased to the trip destination. On no result or no signal, the pin drops at the map centre and the user drags it.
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
