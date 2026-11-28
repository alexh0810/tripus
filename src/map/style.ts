import type { StyleSpecification } from 'maplibre-gl';
import type { Palette } from '../ui/theme';

const MAJOR = ['motorway', 'trunk', 'primary'];

// OpenMapTiles schema layers served by OpenFreeMap. Glyphs are Noto Sans: MapLibre cannot render Fredoka from CSS.
export const buildStyle = (C: Palette): StyleSpecification => ({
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
});
