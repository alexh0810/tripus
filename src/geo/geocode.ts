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
