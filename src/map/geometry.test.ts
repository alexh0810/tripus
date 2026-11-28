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
