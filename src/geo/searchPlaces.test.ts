import { searchPlaces } from './searchPlaces';

const ok = (body: unknown) => vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status: 200 }));
const feature = (props: Record<string, string>, lng = 13.3877, lat = 52.4935) =>
  ({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: [lng, lat] } });
const near = { lat: 52.53, lng: 13.4 };

test('searches near Home and returns name, address and coordinates', async () => {
  const fetchFn = ok({ features: [
    feature({ name: 'Curry 36', street: 'Mehringdamm', housenumber: '36', postcode: '10961', city: 'Berlin', district: 'Kreuzberg' }),
  ] });
  const hits = await searchPlaces('curry 36', near, undefined, fetchFn as unknown as typeof fetch);
  expect(hits).toEqual([{ name: 'Curry 36', address: 'Mehringdamm 36, 10961 Berlin', area: 'Kreuzberg', lat: 52.4935, lng: 13.3877 }]);
  const url = new URL(fetchFn.mock.calls[0][0]);
  expect(url.origin + url.pathname).toBe('https://photon.komoot.io/api/');
  expect(url.searchParams.get('q')).toBe('curry 36');
  expect(url.searchParams.get('lat')).toBe('52.53');
  expect(url.searchParams.get('lon')).toBe('13.4');
});

test('falls back to street or city when parts are missing and skips unnamed hits', async () => {
  const fetchFn = ok({ features: [
    feature({ name: 'Tempelhofer Feld', city: 'Berlin' }),
    feature({ street: 'Somewhere' }),
    feature({ name: 'Tor', street: 'Pariser Platz', city: 'Berlin' }),
  ] });
  const hits = await searchPlaces('x', near, undefined, fetchFn as unknown as typeof fetch);
  expect(hits.map(h => [h.name, h.address])).toEqual([['Tempelhofer Feld', 'Berlin'], ['Tor', 'Pariser Platz, Berlin']]);
});

test('empty list when offline or the service fails', async () => {
  const offline = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
  expect(await searchPlaces('x', near, undefined, offline as unknown as typeof fetch)).toEqual([]);
  const down = vi.fn(async () => new Response('', { status: 500 }));
  expect(await searchPlaces('x', near, undefined, down as unknown as typeof fetch)).toEqual([]);
});
