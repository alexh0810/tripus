import { buildRecapHtml, projectTrail } from './buildRecap';
import type { Place, Trip } from '../model/types';

const at = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();
const place = (over: Partial<Place>): Place => ({
  id: 'x', category: 'visit', name: 'Place', note: '', address: 'Addr', lat: 52.5, lng: 13.4,
  createdAt: 0, memory: '', photoIds: [], ...over,
});

const trip: Trip = {
  id: 't', destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
  home: { address: 'Torstraße 1', lat: 52.53, lng: 13.40 },
  players: [{ id: 'p', name: 'Alex', color: '#FF6B35', avatarPhotoId: 'av' }],
  places: [
    place({ id: 'a', name: 'Brandenburger Tor', lat: 52.516, lng: 13.377, reachedAt: at(5), photoIds: ['ph1', 'ph2'], memory: 'Sunset <script>alert(1)</script>' }),
    place({ id: 'b', name: 'Curry 36', category: 'eat', lat: 52.49, lng: 13.388, reachedAt: at(6) }),
    place({ id: 'c', name: 'Not Yet Visited' }),
  ],
};

const images = { ph1: 'data:image/jpeg;base64,AAA', ph2: 'data:image/jpeg;base64,BBB', av: 'data:image/jpeg;base64,CCC' };

test('groups reached places by day and leaves out unreached ones', () => {
  const html = buildRecapHtml(trip, images);
  expect(html).toContain('Day 1');
  expect(html).toContain('Day 2');
  expect(html.indexOf('Brandenburger Tor')).toBeLessThan(html.indexOf('Curry 36'));
  expect(html).not.toContain('Not Yet Visited');
});

test('titles the recap with the app and destination', () => {
  const html = buildRecapHtml(trip, images);
  expect(html).toContain('<h1>TripUs Berlin</h1>');
  expect(html).toContain('<title>TripUs Berlin</title>');
});

test('says 1 stop, not 1 stops', () => {
  const one = { ...trip, places: [trip.places[0]] };
  expect(buildRecapHtml(one, images)).toContain('<p class="sub">1 stop</p>');
  expect(buildRecapHtml(trip, images)).toContain('<p class="sub">2 stops</p>');
});

test('escapes user text', () => {
  const html = buildRecapHtml(trip, images);
  expect(html).toContain('Sunset &lt;script&gt;');
  expect(html).not.toContain('<script>alert');
});

test('inlines photos and avatars', () => {
  const html = buildRecapHtml(trip, images);
  expect(html).toContain('data:image/jpeg;base64,AAA');
  expect(html).toContain('data:image/jpeg;base64,CCC');
});

test('draws the trail from Home through each stop', () => {
  const html = buildRecapHtml(trip, images);
  const points = html.match(/<polyline points="([^"]+)"/)![1].trim().split(' ');
  expect(points).toHaveLength(3);
});

test('projectTrail fits points inside the box', () => {
  const pts = projectTrail([{ lat: 0, lng: 0 }, { lat: 1, lng: 2 }], 600, 360, 30);
  for (const p of pts) {
    expect(p.x).toBeGreaterThanOrEqual(30);
    expect(p.x).toBeLessThanOrEqual(570);
    expect(p.y).toBeGreaterThanOrEqual(30);
    expect(p.y).toBeLessThanOrEqual(330);
  }
});
