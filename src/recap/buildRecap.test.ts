import { buildRecapHtml, projectTrail, trailKm } from './buildRecap';
import type { Place, Trip } from '../model/types';

const at = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();
const place = (over: Partial<Place>): Place => ({
  id: 'x', category: 'visit', name: 'Place', note: '', address: 'Addr', lat: 52.5, lng: 13.4,
  createdAt: 0, memory: '', photoIds: [], ...over,
});

const trip: Trip = {
  id: 't', destination: 'Berlin', startDate: '2026-12-05', endDate: '2026-12-10',
  home: { address: 'Torstraße 1', lat: 52.53, lng: 13.40 },
  players: [{ id: 'p', name: 'Alex', color: '#F87575', avatarPhotoId: 'av' }],
  places: [
    place({ id: 'a', name: 'Brandenburger Tor', lat: 52.516, lng: 13.377, reachedAt: at(5), photoIds: ['ph1', 'ph2'], memory: 'Sunset <script>alert(1)</script>' }),
    place({ id: 'b', name: 'Curry 36', category: 'eat', lat: 52.49, lng: 13.388, reachedAt: at(6) }),
    place({ id: 'c', name: 'Not Yet Visited' }),
  ],
};

const images = { ph1: 'data:image/jpeg;base64,AAA', ph2: 'data:image/jpeg;base64,BBB', av: 'data:image/jpeg;base64,CCC' };
const html = () => buildRecapHtml(trip, images);

test('cover: logo, "TripUs <destination>" wordmark and full date line', () => {
  expect(html()).toContain('<title>TripUs Berlin</title>');
  expect(html()).toContain('<h1 class="word">TripUs Berlin</h1>');
  expect(html()).toContain('Sat 5 Dec – Thu 10 Dec 2026 · 6 days');
  expect(html()).toContain('<symbol id="logo" viewBox="0 0 160 160">');
});

test('stats: stops, photos and km of trail', () => {
  expect(html()).toContain('<b>2</b><span>stops</span>');
  expect(html()).toContain('<b>2</b><span>photos</span>');
  expect(html()).toMatch(/<b>\d+\.\d<\/b><span>km of trail<\/span>/);
});

test('singular words for one stop, one photo, one day', () => {
  const one = { ...trip, endDate: '2026-12-05', places: [{ ...trip.places[0], photoIds: ['ph1'] }] };
  const h = buildRecapHtml(one, images);
  expect(h).toContain('<b>1</b><span>stop</span>');
  expect(h).toContain('<b>1</b><span>photo</span>');
  expect(h).toContain('· 1 day');
});

test('groups reached places by day with numbered stops and leaves out unreached ones', () => {
  const h = html();
  expect(h).toContain('<h2>Day 1</h2><small>Sat 5 Dec</small>');
  expect(h).toContain('<h2>Day 2</h2><small>Sun 6 Dec</small>');
  expect(h).toContain('<span class="n visit">1</span>Brandenburger Tor<span class="tag visit">Visit</span>');
  expect(h).toContain('<span class="n eat">2</span>Curry 36<span class="tag eat">Eat &amp; Drink</span>');
  expect(h).not.toContain('Not Yet Visited');
});

test('memory notes are escaped and stops without one show none', () => {
  const h = html();
  expect(h).toContain('<p class="memory">“Sunset &lt;script&gt;alert(1)&lt;/script&gt;”</p>');
  expect(h).not.toContain('<script>alert');
  expect(h.match(/class="memory"/g)).toHaveLength(1);
});

test('photos are inlined as polaroids, the avatar as a face', () => {
  const h = html();
  expect(h.match(/<div class="polaroid"><img src="data:image\/jpeg;base64,/g)).toHaveLength(2);
  expect(h).toContain('<span class="avatar" style="box-shadow:0 0 0 3px #F87575"><img src="data:image/jpeg;base64,CCC" alt=""></span>');
});

test('map: trail from Home through each stop, numbered pins coloured by category, labels and caption', () => {
  const h = html();
  expect(h.match(/<polyline points="([^"]+)"/)![1].trim().split(' ')).toHaveLength(3);
  expect(h).toMatch(/stroke="#5C95FF"\/><text class="num"[^>]*>1<\/text>/);
  expect(h).toMatch(/stroke="#E05656"\/><text class="num"[^>]*>2<\/text>/);
  expect(h).toMatch(/<text class="label"[^>]*>Home<\/text>/);
  expect(h).toMatch(/<text class="label"[^>]*>Curry 36<\/text>/);
  expect(h).toContain('Dotted line: the order we got there, starting at Home.');
});

test('footer and offline fonts: no external stylesheet, font CSS inlined', () => {
  const h = buildRecapHtml(trip, images, '@font-face{font-family:"Gochi Hand"}');
  expect(h).toContain('Made with TripUs · 5–10 Dec 2026');
  expect(h).toContain('@font-face{font-family:"Gochi Hand"}');
  expect(h).not.toContain('fonts.googleapis.com');
});

test('projectTrail fits points inside the box and keeps east-west distances true', () => {
  // 0.01° of longitude at 52.5°N is about 0.61 × 0.01° of latitude
  const pts = projectTrail([{ lat: 52.5, lng: 13.4 }, { lat: 52.51, lng: 13.41 }], 400, 400, 30);
  for (const p of pts) {
    expect(p.x).toBeGreaterThanOrEqual(30);
    expect(p.x).toBeLessThanOrEqual(370);
    expect(p.y).toBeGreaterThanOrEqual(30);
    expect(p.y).toBeLessThanOrEqual(370);
  }
  const dx = Math.abs(pts[1].x - pts[0].x), dy = Math.abs(pts[1].y - pts[0].y);
  expect(dx / dy).toBeCloseTo(Math.cos((52.505 * Math.PI) / 180), 2);
});

test('trailKm sums great-circle distances', () => {
  expect(trailKm([{ lat: 52, lng: 13 }, { lat: 53, lng: 13 }])).toBeCloseTo(111.2, 0);
  expect(trailKm([{ lat: 52, lng: 13 }])).toBe(0);
});

test('polaroid tape sits centred on the photo', () => {
  expect(html()).toContain('transform:translateX(-50%)');
});
