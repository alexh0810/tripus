import * as maplibregl from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { usePalette } from '../ui/theme';
import type { LatLng } from '../model/types';
import { buildStyle } from './style';

type Props = { value: LatLng; onChange: (p: LatLng) => void; className?: string };

export function PinPicker({ value, onChange, className }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const palette = usePalette();
  const changed = useRef(onChange);
  changed.current = onChange;

  useEffect(() => {
    const map = new maplibregl.Map({ container: box.current!, style: buildStyle(palette), center: [value.lng, value.lat], zoom: 15 });
    const marker = new maplibregl.Marker({ draggable: true, color: palette.crimson }).setLngLat([value.lng, value.lat]).addTo(map);
    marker.on('dragend', () => {
      const p = marker.getLngLat();
      changed.current({ lat: p.lat, lng: p.lng });
    });
    map.on('click', e => {
      const { lngLat } = e as { lngLat: LatLng };
      marker.setLngLat([lngLat.lng, lngLat.lat]);
      changed.current({ lat: lngLat.lat, lng: lngLat.lng });
    });
    return () => { map.remove(); };
    // mount-only: after mount the marker owns the position
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={box} role="application" aria-label="Map. Drag the pin or tap the right spot." className={className} />;
}
