import type { LatLng, Place, Trip } from '../model/types';
import { dayNumber, reachedInOrder, trailPoints, tripDayCount } from '../model/rules';
import { getPhoto } from '../store/db';
import { RECAP_MAX, resizeImage } from '../photos/resize';
import { blobToDataUrl } from '../platform/base64';
import { shareOrDownload } from '../platform/share';
import logoSvg from '../../docs/brand/icon.svg?raw';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
const rad = (deg: number) => (deg * Math.PI) / 180;

const MAP_W = 400;
const MAP_PAD = 36;

// Equirectangular with lng scaled by cos(mean lat): true shape at city scale.
const flat = (points: LatLng[]) => {
  const k0 = Math.cos(rad(points.reduce((s, p) => s + p.lat, 0) / points.length));
  return points.map((p) => ({ x: p.lng * k0, y: p.lat }));
};

const span = (pts: { x: number; y: number }[]) => {
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { minX: Math.min(...xs), minY: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};

export function projectTrail(points: LatLng[], w = MAP_W, h = MAP_W, pad = MAP_PAD) {
  if (!points.length) return [];
  const pts = flat(points);
  const s = span(pts);
  const k = Math.min((w - 2 * pad) / (s.w || 1), (h - 2 * pad) / (s.h || 1));
  const offX = (w - s.w * k) / 2, offY = (h - s.h * k) / 2;
  return pts.map((p) => ({ x: offX + (p.x - s.minX) * k, y: h - offY - (p.y - s.minY) * k }));
}

const mapHeight = (points: LatLng[]) => {
  if (points.length < 2) return 240;
  const s = span(flat(points));
  const inner = MAP_W - 2 * MAP_PAD;
  return Math.min(440, Math.max(240, Math.round(s.w ? (inner * s.h) / s.w : inner) + 2 * MAP_PAD));
};

export function trailKm(points: LatLng[]) {
  let km = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
    km += 2 * 6371 * Math.asin(Math.sqrt(h));
  }
  return km;
}

const isoDate = (iso: string, plusDays = 0) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d + plusDays);
};
const dayMonth = (d: Date, weekday = false) =>
  d.toLocaleDateString('en-GB', weekday ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });
const month = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short' });

function coverDates(trip: Trip) {
  const a = isoDate(trip.startDate), b = isoDate(trip.endDate);
  const yearA = a.getFullYear() === b.getFullYear() ? '' : ` ${a.getFullYear()}`;
  return `${dayMonth(a, true)}${yearA} – ${dayMonth(b, true)} ${b.getFullYear()} · ${plural(tripDayCount(trip), 'day')}`;
}

function footerDates(trip: Trip) {
  const a = isoDate(trip.startDate), b = isoDate(trip.endDate);
  if (a.getFullYear() !== b.getFullYear()) return `${dayMonth(a)} ${a.getFullYear()} – ${dayMonth(b)} ${b.getFullYear()}`;
  if (a.getMonth() !== b.getMonth()) return `${dayMonth(a)} – ${dayMonth(b)} ${b.getFullYear()}`;
  return `${a.getDate()}–${b.getDate()} ${month(b)} ${b.getFullYear()}`;
}

const LOGO_SYMBOL = `<symbol id="logo" viewBox="0 0 160 160">${logoSvg
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<title>[\s\S]*?<\/title>/, '')
  .trim()}</symbol>`;

const RING = { visit: '#6C8EAD', eat: '#FF3C38' } as const;
const TAG = { visit: 'Visit', eat: 'Eat &amp; Drink' } as const;

function mapSvg(trip: Trip, reached: Place[]) {
  const points = trailPoints(trip);
  const h = mapHeight(points);
  const pts = projectTrail(points, MAP_W, h);
  const f = (n: number) => n.toFixed(1);
  const label = (x: number, y: number, text: string) => {
    const right = x < MAP_W - 130;
    return `<text class="label" x="${f(right ? x + 20 : x - 20)}" y="${f(y + 4)}"${right ? '' : ' text-anchor="end"'}>${esc(text)}</text>`;
  };
  const [home, ...stops] = pts;
  const homePin = `<circle cx="${f(home.x)}" cy="${f(home.y)}" r="15" fill="#fff" stroke="#1F2A37" stroke-width="3"/>`
    + `<path d="M${f(home.x - 7)} ${f(home.y + 1)}l7-6 7 6M${f(home.x - 5)} ${f(home.y)}v7h10v-7" fill="none" stroke="#1F2A37" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const pins = stops.map((p, i) =>
    `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="14" fill="#fff" stroke-width="3" stroke="${RING[reached[i].category]}"/>`
    + `<text class="num" x="${f(p.x)}" y="${f(p.y + 5)}" text-anchor="middle">${i + 1}</text>`).join('');
  const labels = [label(home.x, home.y, 'Home'), ...stops.map((p, i) => label(p.x, p.y, reached[i].name))].join('');
  return `<svg viewBox="0 0 ${MAP_W} ${h}" role="img" aria-label="Trail map: Home, then ${plural(reached.length, 'stop')} in the order the group reached them">`
    + `<polyline points="${pts.map((p) => `${f(p.x)},${f(p.y)}`).join(' ')}" fill="none" stroke="#FF8C42" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.5 11"/>`
    + `${homePin}${pins}${labels}</svg>`;
}

const STYLE = `
:root{--orange:#FF8C42;--yellow:#FFF275;--cream:#FFF8D6;--wine:#A23E48;--slate:#6C8EAD;--ink:#1F2A37;--paper:#FFFDF2;--muted:#5B6472;--line:#EFE6C4;--eat:#FF3C38}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font-family:Nunito,system-ui,sans-serif;line-height:1.5}
main{max-width:640px;margin:0 auto;padding:28px 16px 40px}
h1,h2,h3{margin:0;font-weight:600;font-family:Fredoka,system-ui,sans-serif}
.cover{display:flex;align-items:center;gap:14px}
.cover svg{width:64px;height:64px;border-radius:16px;flex:none}
.word{font-family:"Gochi Hand",cursive;font-weight:400;font-size:40px;line-height:1;color:var(--wine)}
.dates{color:var(--muted);margin:2px 0 0}
.players{display:flex;gap:14px;flex-wrap:wrap;margin:20px 0}
.player{margin:0;text-align:center;font-weight:700;font-size:13px;width:60px;overflow:hidden;text-overflow:ellipsis}
.avatar{width:52px;height:52px;border-radius:50%;border:3px solid #fff;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:Fredoka;font-weight:600;font-size:22px;margin:0 auto 6px;background:var(--yellow)}
.avatar img{width:100%;height:100%;object-fit:cover}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:20px}
.stat{background:#fff;border-radius:16px;box-shadow:0 3px 0 var(--line);padding:10px 8px;text-align:center}
.stat b{display:block;font-family:Fredoka;font-weight:600;font-size:26px;color:var(--wine);line-height:1.1}
.stat span{font-size:12px;color:var(--muted)}
.map{background:var(--cream);border-radius:24px;overflow:hidden;margin:0 0 6px}
.map svg{display:block;width:100%;height:auto}
.map .label{font:700 11px Nunito,sans-serif;fill:var(--ink);paint-order:stroke;stroke:var(--cream);stroke-width:4px;stroke-linejoin:round}
.map .num{font:600 13px Fredoka,sans-serif;fill:var(--ink)}
.mapnote{font-size:12px;color:var(--muted);text-align:center;margin:0 0 28px}
.day{margin-bottom:28px}
.chip{display:inline-flex;align-items:baseline;gap:8px;background:var(--yellow);box-shadow:0 3px 0 #D9C843;border-radius:999px;padding:6px 16px;margin-bottom:14px}
.chip h2{font-size:20px}.chip small{font-size:14px;color:var(--ink)}
.stop{background:#fff;border-radius:16px;box-shadow:0 3px 0 var(--line);padding:14px 14px 18px;margin-bottom:14px}
.stop h3{font-size:18px;display:flex;align-items:center;gap:10px}
.n{width:28px;height:28px;flex:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:14px;color:#fff}
.n.visit{background:var(--slate)}.n.eat{background:var(--eat)}
.tag{margin-left:auto;font:700 12px Nunito,sans-serif;border-radius:999px;padding:2px 10px;white-space:nowrap}
.tag.visit{background:#E3EBF3;color:var(--wine)}.tag.eat{background:#FFE0DE;color:#B3201D}
.memory{font-family:"Gochi Hand",cursive;font-size:21px;line-height:1.25;color:var(--wine);margin:10px 0 0 38px}
.photos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:14px 4px 0}
.polaroid{position:relative;background:#fff;padding:5px 5px 18px;box-shadow:0 3px 8px rgba(31,42,55,.2)}
.polaroid:nth-child(odd){transform:rotate(-3deg)}.polaroid:nth-child(even){transform:rotate(3deg)}
.polaroid img{display:block;width:100%;aspect-ratio:1;object-fit:cover}
.polaroid::before{content:"";position:absolute;top:-7px;left:50%;width:42%;height:13px;transform:translateX(-50%) rotate(-4deg);background:rgba(247,197,159,.85)}
footer{display:flex;align-items:center;justify-content:center;gap:8px;color:var(--muted);font-size:13px;border-top:2px dashed var(--line);padding-top:18px}
footer svg{width:24px;height:24px;border-radius:6px}`;

export function buildRecapHtml(trip: Trip, images: Record<string, string>, fontCss = '') {
  const reached = reachedInOrder(trip.places);
  const title = `TripUs ${esc(trip.destination)}`;
  const photoCount = reached.reduce((n, p) => n + p.photoIds.filter((id) => images[id]).length, 0);

  const players = trip.players.map((p) => {
    const img = p.avatarPhotoId && images[p.avatarPhotoId];
    const face = img ? `<img src="${img}" alt="">` : esc(p.name.trim().charAt(0).toUpperCase());
    return `<figure class="player"><span class="avatar" style="box-shadow:0 0 0 3px ${p.color}">${face}</span>${esc(p.name)}</figure>`;
  }).join('');

  const byDay = new Map<number, Place[]>();
  reached.forEach((p) => {
    const d = dayNumber(trip, p.reachedAt!);
    byDay.set(d, [...(byDay.get(d) ?? []), p]);
  });

  let stop = 0;
  const days = [...byDay.entries()].map(([day, places]) => `
<section class="day"><div class="chip"><h2>Day ${day}</h2><small>${esc(dayMonth(isoDate(trip.startDate, day - 1), true))}</small></div>
${places.map((p) => {
    const photos = p.photoIds.filter((id) => images[id])
      .map((id) => `<div class="polaroid"><img src="${images[id]}" alt="Photo at ${esc(p.name)}"></div>`).join('');
    return `<article class="stop"><h3><span class="n ${p.category}">${++stop}</span>${esc(p.name)}<span class="tag ${p.category}">${TAG[p.category]}</span></h3>`
      + (p.memory.trim() ? `<p class="memory">“${esc(p.memory.trim())}”</p>` : '')
      + (photos ? `<div class="photos">${photos}</div>` : '')
      + '</article>';
  }).join('\n')}
</section>`).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>${fontCss}${STYLE}</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${LOGO_SYMBOL}</defs></svg>
<main>
<header class="cover"><svg role="img" aria-label="TripUs"><use href="#logo"/></svg><div><h1 class="word">${title}</h1><p class="dates">${coverDates(trip)}</p></div></header>
<div class="players">${players}</div>
<div class="stats"><div class="stat"><b>${reached.length}</b><span>${reached.length === 1 ? 'stop' : 'stops'}</span></div><div class="stat"><b>${photoCount}</b><span>${photoCount === 1 ? 'photo' : 'photos'}</span></div><div class="stat"><b>${trailKm(trailPoints(trip)).toFixed(1)}</b><span>km of trail</span></div></div>
<figure class="map">${mapSvg(trip, reached)}</figure>
<p class="mapnote">Dotted line: the order we got there, starting at Home.</p>
${days || '<p>No stops yet.</p>'}
<footer><svg aria-hidden="true"><use href="#logo"/></svg>Made with TripUs · ${footerDates(trip)}</footer>
</main></body></html>`;
}

export async function shareRecap(trip: Trip) {
  const ids = [
    ...reachedInOrder(trip.places).flatMap((p) => p.photoIds),
    ...trip.players.flatMap((p) => (p.avatarPhotoId ? [p.avatarPhotoId] : [])),
  ];
  const images: Record<string, string> = {};
  for (const id of ids) {
    const blob = await getPhoto(id);
    if (blob) images[id] = await blobToDataUrl(await resizeImage(blob, RECAP_MAX));
  }
  const { RECAP_FONT_CSS } = await import('./recapFonts');
  const name = `${trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-tripus-recap.html`;
  await shareOrDownload(new File([buildRecapHtml(trip, images, RECAP_FONT_CSS)], name, { type: 'text/html' }));
}
