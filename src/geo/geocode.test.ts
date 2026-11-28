import { geocode, resetGeocodeThrottle } from './geocode';

const ok = (body: unknown) => vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status: 200 }));

beforeEach(() => resetGeocodeThrottle());

test('adds the destination when the address lacks it and returns coordinates', async () => {
  const fetchFn = ok([{ lat: '52.5163', lon: '13.3777' }]);
  expect(await geocode('Pariser Platz', 'Berlin', fetchFn as unknown as typeof fetch)).toEqual({ lat: 52.5163, lng: 13.3777 });
  const url = new URL(fetchFn.mock.calls[0][0]);
  expect(url.searchParams.get('q')).toBe('Pariser Platz, Berlin');
  expect(url.searchParams.get('limit')).toBe('1');
});

test('does not repeat the destination', async () => {
  const fetchFn = ok([{ lat: '1', lon: '2' }]);
  await geocode('Pariser Platz, 10117 Berlin', 'Berlin', fetchFn as unknown as typeof fetch);
  expect(new URL(fetchFn.mock.calls[0][0]).searchParams.get('q')).toBe('Pariser Platz, 10117 Berlin');
});

test('null when nothing is found', async () => {
  expect(await geocode('Nowhere', 'Berlin', ok([]) as unknown as typeof fetch)).toBeNull();
});

test('null when offline', async () => {
  const fetchFn = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
  expect(await geocode('Pariser Platz', 'Berlin', fetchFn as unknown as typeof fetch)).toBeNull();
});
