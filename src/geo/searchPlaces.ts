import type { LatLng } from '../model/types';

export type PlaceHit = { name: string; address: string; area?: string; lat: number; lng: number };

type Props = { name?: string; street?: string; housenumber?: string; postcode?: string; city?: string; district?: string; locality?: string };
type Feature = { properties: Props; geometry: { coordinates: [number, number] } };

// Photon (OpenStreetMap data) allows search-as-you-type; Nominatim's usage policy does not.
export async function searchPlaces(query: string, near: LatLng, signal?: AbortSignal, fetchFn: typeof fetch = fetch): Promise<PlaceHit[]> {
  const params = new URLSearchParams({ q: query, limit: '5', lang: 'en', lat: String(near.lat), lon: String(near.lng) });
  try {
    const res = await fetchFn(`https://photon.komoot.io/api/?${params}`, { signal });
    if (!res.ok) return [];
    const { features } = (await res.json()) as { features: Feature[] };
    return features.filter(f => f.properties.name).map(({ properties: p, geometry }) => {
      const street = [p.street, p.housenumber].filter(Boolean).join(' ');
      const town = [p.postcode, p.city].filter(Boolean).join(' ');
      return {
        name: p.name!,
        address: [street, town].filter(Boolean).join(', '),
        area: p.district ?? p.locality,
        lat: geometry.coordinates[1],
        lng: geometry.coordinates[0],
      };
    });
  } catch {
    return [];
  }
}
