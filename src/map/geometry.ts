import type { LatLng } from '../model/types';

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const lerp = (a: LatLng, b: LatLng, t: number): LatLng => ({
  lat: a.lat + (b.lat - a.lat) * t,
  lng: a.lng + (b.lng - a.lng) * t,
});

// No @types/geojson in this install, so the one shape we need is typed here.
export type TrailFeature = { type: 'Feature'; properties: Record<string, never>; geometry: { type: 'LineString'; coordinates: [number, number][] } };

export function trailGeoJson(points: LatLng[]): TrailFeature {
  return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points.map((p): [number, number] => [p.lng, p.lat]) } };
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
