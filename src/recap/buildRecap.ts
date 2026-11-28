import type { LatLng, Trip } from '../model/types';
import { dayNumber, reachedInOrder, trailPoints } from '../model/rules';
import { getPhoto } from '../store/db';
import { RECAP_MAX, resizeImage } from '../photos/resize';
import { blobToDataUrl } from '../platform/base64';
import { shareOrDownload } from '../platform/share';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// shortcut: plain lat/lng scaling, no map projection; fine at city scale, upgrade if trips span countries
export function projectTrail(points: LatLng[], w = 600, h = 360, pad = 30) {
  if (!points.length) return [];
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const k = Math.min((w - 2 * pad) / (maxLng - minLng || 1), (h - 2 * pad) / (maxLat - minLat || 1));
  return points.map((p) => ({ x: pad + (p.lng - minLng) * k, y: h - pad - (p.lat - minLat) * k }));
}

const dateLabel = (trip: Trip, day: number) => {
  const [y, m, d] = trip.startDate.split('-').map(Number);
  return new Date(y, m - 1, d + day - 1).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export function buildRecapHtml(trip: Trip, images: Record<string, string>) {
  const reached = reachedInOrder(trip.places);
  const pts = projectTrail(trailPoints(trip));
  const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dots = pts.map((p, i) =>
    `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="#fff" stroke="${i ? '#FF6B35' : '#0D2B45'}" stroke-width="4"/>` +
    `<text x="${p.x.toFixed(1)}" y="${(p.y + 5).toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" fill="#0D2B45">${i || 'H'}</text>`).join('');

  const byDay = new Map<number, typeof reached>();
  reached.forEach((p) => {
    const d = dayNumber(trip, p.reachedAt!);
    byDay.set(d, [...(byDay.get(d) ?? []), p]);
  });

  const players = trip.players.map((p) => {
    const img = p.avatarPhotoId && images[p.avatarPhotoId];
    const face = img ? `<img src="${img}" alt="">` : esc(p.name.charAt(0).toUpperCase());
    return `<figure class="player"><span class="avatar" style="box-shadow:0 0 0 3px ${p.color}">${face}</span><figcaption>${esc(p.name)}</figcaption></figure>`;
  }).join('');

  let stop = 0;
  const days = [...byDay.entries()].map(([day, places]) => `
    <section><h2>Day ${day} <small>· ${esc(dateLabel(trip, day))}</small></h2>
    ${places.map((p) => `
      <article><h3><span class="num">${++stop}</span>${esc(p.name)}</h3>
      ${p.memory.trim() ? `<blockquote>${esc(p.memory)}</blockquote>` : ''}
      <div class="photos">${p.photoIds.filter((id) => images[id]).map((id) => `<img src="${images[id]}" alt="Photo at ${esc(p.name)}">`).join('')}</div>
      </article>`).join('')}
    </section>`).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TripUs ${esc(trip.destination)}</title>
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Nunito:wght@400;700&display=swap" rel="stylesheet">
<style>
body{margin:0;background:#FAFAEE;color:#0D2B45;font-family:Nunito,system-ui,sans-serif}
main{max-width:640px;margin:0 auto;padding:32px 16px 48px}
h1,h2,h3{font-family:Fredoka,system-ui,sans-serif;margin:0}
h1{font-size:34px;color:#004E89}.sub{color:#4A5D70;margin:4px 0 20px}
.players{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:20px}.player{margin:0;text-align:center;font-weight:700;font-size:13px}
.avatar{width:48px;height:48px;border-radius:50%;border:3px solid #fff;background:#F7C59F;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:Fredoka;font-size:20px;margin:0 auto 6px}
.avatar img{width:100%;height:100%;object-fit:cover}
svg{width:100%;height:auto;background:#EFEFD0;border-radius:24px;margin-bottom:24px}
section{margin-bottom:24px}h2{font-size:22px;margin-bottom:10px}h2 small{font-size:14px;color:#4A5D70}
article{background:#fff;border-radius:16px;box-shadow:0 3px 0 #E6E1C4;padding:14px;margin-bottom:12px}
h3{font-size:18px;display:flex;align-items:center;gap:10px}
.num{width:28px;height:28px;border-radius:50%;background:#F7C59F;display:inline-flex;align-items:center;justify-content:center;font-size:14px}
blockquote{margin:10px 0 0 38px;font-style:italic}
.photos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}
.photos img{width:100%;aspect-ratio:1;object-fit:cover;border:5px solid #fff;box-shadow:0 2px 8px rgba(13,43,69,.2)}
</style></head><body><main>
<h1>TripUs ${esc(trip.destination)}</h1>
<p class="sub">${reached.length} ${reached.length === 1 ? 'stop' : 'stops'}</p>
<div class="players">${players}</div>
<svg viewBox="0 0 600 360" role="img" aria-label="Trail map of the trip"><polyline points="${polyline}" fill="none" stroke="#FF6B35" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.5 12"/>${dots}</svg>
${days || '<p>No stops yet.</p>'}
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
  const name = `${trip.destination.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-tripus-recap.html`;
  await shareOrDownload(new File([buildRecapHtml(trip, images)], name, { type: 'text/html' }));
}
