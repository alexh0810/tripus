import * as maplibregl from 'maplibre-gl';
import type { GeoJSONSource, PaddingOptions } from 'maplibre-gl';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { placesForDay, tokenPosition, trailPoints } from '../model/rules';
import type { DayFilter, LatLng, Trip } from '../model/types';
import { GroupToken } from '../ui/GroupToken';
import { sheetHeight } from '../ui/Sheet';
import { usePalette } from '../ui/theme';
import { animateMarker, boundsOf, trailGeoJson } from './geometry';
import { HomePin, Pin } from './Pin';
import { buildStyle } from './style';

type Props = {
  trip: Trip;
  focusDay?: DayFilter;
  onOpenPlace?: (id: string) => void;
  interactive?: boolean;
  fitPadding?: number | PaddingOptions;
  className?: string;
};

// Room for the header on top and the half-open list sheet below, so pins and the token stay in view.
const mainPadding = (): PaddingOptions =>
  ({ top: 150, bottom: sheetHeight('half', window.innerHeight) + 48, left: 80, right: 80 }); // sides fit a 4-face token
const ll = (p: LatLng): [number, number] => [p.lng, p.lat];

export function TripMap({ trip, focusDay = 'all', onOpenPlace, interactive = true, fitPadding, className }: Props) {
  const padding = () => fitPadding ?? mainPadding();
  const { planned, anyDay } = placesForDay(trip, focusDay);
  const shown = new Set([...planned, ...anyDay].map(p => p.id));
  const fitAll = (m: maplibregl.Map, duration: number) => {
    // A chosen day frames its own stops; with none planned, everything still shown.
    const pts = [trip.home, ...(focusDay !== 'all' && planned.length ? planned : [...planned, ...anyDay])];
    m.fitBounds(boundsOf(pts), { padding: padding(), maxZoom: pts.length > 1 ? 15 : 14, duration });
  };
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
  const palette = usePalette();
  const latest = useRef({ trip, palette });
  latest.current = { trip, palette };
  // setStyle drops runtime layers, so the trail is re-added after every style load.
  const addTrail = (m: maplibregl.Map) => {
    m.addSource('trail', { type: 'geojson', data: trailGeoJson(trailPoints(latest.current.trip)) });
    m.addLayer({
      id: 'trail', type: 'line', source: 'trail',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': latest.current.palette.crimson, 'line-width': 5, 'line-dasharray': [0.1, 2.2] },
    });
  };

  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current!, style: buildStyle(palette), center: ll(trip.home), zoom: 13, interactive,
      attributionControl: { compact: true },
    });
    map.current = m;
    home.current = new maplibregl.Marker({ element: homeEl }).setLngLat(ll(trip.home)).addTo(m);
    token.current = new maplibregl.Marker({ element: tokenEl, anchor: 'bottom' }).setLngLat(ll(tokenAt.current)).addTo(m);
    m.on('load', () => {
      addTrail(m);
      fitAll(m, 0);
      setLoaded(true);
    });
    return () => { m.remove(); map.current = null; pins.current = {}; }; // markers die with the map
    // mount-only: the effects below sync later trip changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const styled = useRef(palette);
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded || styled.current === palette) return;
    styled.current = palette;
    m.setStyle(buildStyle(palette), { diff: false });
    m.once('style.load', () => addTrail(m));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette, loaded]);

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

  const placeCount = trip.places.length;
  const seenCount = useRef(placeCount);
  useEffect(() => {
    if (!loaded || !map.current || placeCount <= seenCount.current) { seenCount.current = placeCount; return; }
    seenCount.current = placeCount;
    fitAll(map.current, 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, placeCount]);

  useEffect(() => {
    if (loaded && map.current) fitAll(map.current, 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusDay]);

  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('trail') as GeoJSONSource | undefined)?.setData(trailGeoJson(trailPoints(trip)));
  }, [loaded, trip]);

  const pos = tokenPosition(trip);
  useEffect(() => {
    const from = tokenAt.current;
    if (!token.current || (from.lat === pos.lat && from.lng === pos.lng)) return;
    tokenAt.current = pos;
    map.current?.easeTo({ center: ll(pos), padding: padding(), duration: 900 });
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return animateMarker(token.current, from, pos, reduce ? 0 : 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos.lat, pos.lng]);

  return (
    <div ref={box} className={`isolate ${className ?? ''}`}>
      {createPortal(<HomePin />, homeEl)}
      {createPortal(<GroupToken players={trip.players} />, tokenEl)}
      {trip.places.filter(p => shown.has(p.id)).map(p =>
        createPortal(<Pin place={p} onOpen={onOpenPlace && (() => onOpenPlace(p.id))} />, elFor(p.id), p.id))}
    </div>
  );
}
