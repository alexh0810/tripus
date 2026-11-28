import { exportBackup, importBackup } from '../backup/backup';
import { TripMap } from '../map/TripMap';
import { tripDayCount } from '../model/rules';
import { shareRecap } from '../recap/buildRecap';
import { usePhotoUrl } from '../store/usePhotoUrl';
import { Avatar } from '../ui/Avatar';
import { Button, IconButton } from '../ui/Button';
import { ChevronLeftIcon, ShareIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { shortDate } from './dates';
import { recapDays } from './recapDays';
import type { Store, Toast } from './types';

type Props = { store: Store; onBack: () => void; toast: Toast; onImported?: () => void };

export function Recap({ store, onBack, toast, onImported = () => window.location.reload() }: Props) {
  const trip = store.trip!;
  const days = recapDays(trip);
  const stops = days.reduce((n, d) => n + d.places.length, 0);

  async function share() {
    try { await shareRecap(trip); }
    catch { toast("Couldn't create the recap. Try again."); } // a closed share sheet resolves, not rejects
  }

  async function backup() {
    try { await exportBackup(trip); }
    catch { toast("Couldn't export the backup. Try again."); }
  }

  async function restore(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!window.confirm('Replace the current trip with this backup? The current trip will be lost.')) return;
    try {
      await importBackup(file); // resolves to the imported Trip, already saved; reload picks it up
      onImported();
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : "That file isn't a TripUs backup.");
    }
  }

  return (
    <Page>
      <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
      <div className="flex flex-col gap-1">
        <h1 className="m-0 font-display text-[32px] font-semibold">TripUs {trip.destination}</h1>
        <div className="text-[15px] text-muted">
          {shortDate(trip.startDate)} – {shortDate(trip.endDate)} · {tripDayCount(trip)} {tripDayCount(trip) === 1 ? 'day' : 'days'} · {stops} {stops === 1 ? 'stop' : 'stops'}
        </div>
      </div>
      <div className="flex flex-wrap gap-3.5">
        {trip.players.map(p => (
          <div key={p.id} className="flex w-[60px] flex-col items-center gap-1.5">
            <Avatar player={p} />
            <span className="max-w-[60px] truncate text-[13px] font-bold">{p.name}</span>
          </div>
        ))}
      </div>
      <TripMap trip={trip} interactive={false} fitPadding={40} className="h-80 flex-none overflow-hidden rounded-3xl" />

      {stops === 0 && (
        <p className="m-0 rounded-2xl bg-white p-4 text-muted shadow-card">No stops yet. Tick a place on the map to start your trail.</p>
      )}
      {days.map(d => (
        <section key={d.day} className="flex flex-col gap-2.5">
          <h2 className="m-0 font-display text-xl font-semibold">
            Day {d.day} <span className="text-sm font-medium text-muted">· {d.date}</span>
          </h2>
          {d.places.map(p => (
            <div key={p.id} className="flex flex-col gap-2.5 rounded-2xl bg-white px-3.5 py-3 shadow-card">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 flex-none items-center justify-center rounded-full bg-yellow font-display text-sm font-semibold">{p.stop}</span>
                <span className="flex-1 font-bold">{p.name}</span>
                <span className="text-[13px] text-muted">{p.photoIds.length} photos</span>
              </div>
              {p.memory.trim() && <p className="m-0 pl-[38px] text-[15px] leading-snug italic">“{p.memory}”</p>}
              {p.photoIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {p.photoIds.map(id => <Thumb key={id} photoId={id} alt={`Photo at ${p.name}`} />)}
                </div>
              )}
            </div>
          ))}
        </section>
      ))}

      <Button onClick={share}><ShareIcon />Share recap</Button>
      <Button variant="secondary" onClick={backup}>Export backup</Button>
      <label className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full border-2 border-line bg-white font-display font-semibold text-ink shadow-pop-line">
        Import backup
        <input type="file" accept="application/json,.json" aria-label="Import backup" className="absolute size-px opacity-0"
          onChange={e => restore(e.currentTarget)} />
      </label>
    </Page>
  );
}

function Thumb({ photoId, alt }: { photoId: string; alt: string }) {
  const url = usePhotoUrl(photoId);
  if (!url) return null;
  return <img src={url} alt={alt} className="size-16 rounded-lg border-[3px] border-white object-cover shadow-[0_2px_6px_rgba(31,42,55,0.2)]" />;
}
