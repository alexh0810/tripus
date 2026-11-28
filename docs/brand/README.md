# TripUs brand

App name: **TripUs**. Chosen 2026-11-28: logo **B, "Snappy the camera"**, with a **Gochi Hand** wordmark.

## Logo

- `icon.svg`: full-bleed square, 160-unit viewBox, rendered at 512 px. iOS and Android round the corners themselves, so the square has none. The camera stays inside the central 80% circle, so it also works as a maskable Android icon.
- Use it as `public/icon.svg` (master plan Task 9) in place of the placeholder pin.
- Colours: Orange `#FF6B35` background, Cream `#FAFAEE` body, Navy `#004E89` band, Ink `#0D2B45` lens, eyes and viewfinder, Blue `#1A659E` lens ring, Peach `#F7C59F` blush and flash.

## Fonts

| Use | Font | Weights |
|---|---|---|
| Wordmark "TripUs" (new-trip screen title, loading screen) | Gochi Hand | 400 (its only weight) |
| Headings and buttons | Fredoka | 500, 600 |
| Body text | Nunito | 400, 700 |

Keep Gochi Hand to large display text (28 px and up). It is hard to read in lists, labels and buttons.

All three are open-source Google Fonts (SIL Open Font License). They are bundled with `@fontsource/*` so they work offline.
