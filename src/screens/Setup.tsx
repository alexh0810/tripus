import { useEffect, useRef, useState } from 'react';
import { importBackup } from '../backup/backup';
import { geocode } from '../geo/geocode';
import { PLAYER_COLORS, type Player } from '../model/types';
import { Avatar } from '../ui/Avatar';
import { Button, IconButton } from '../ui/Button';
import { CameraIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '../ui/icons';
import { InstallHint } from '../ui/InstallHint';
import { Page } from '../ui/Page';
import type { Store, Toast } from './types';
import { useTheme, type ThemeName } from '../ui/theme';

type DraftPlayer = Player & { file?: File; preview?: string };

const newPlayer = (i: number): DraftPlayer => ({ id: crypto.randomUUID(), name: '', color: PLAYER_COLORS[i % PLAYER_COLORS.length] });

const INPUT = 'h-12 rounded-[14px] border-2 border-line bg-paper px-3.5 text-base font-normal text-ink';
const LABEL = 'flex flex-col gap-1.5 text-sm font-bold';

type Props = { store: Store; toast: Toast; onDone: () => void; onBack?: () => void; onRestored?: () => void };

export function Setup({ store, toast, onDone, onBack, onRestored = () => location.reload() }: Props) {
  const [theme, setTheme] = useTheme();
  const trip = store.trip;
  const [dest, setDest] = useState(trip?.destination ?? '');
  const [start, setStart] = useState(trip?.startDate ?? '');
  const [end, setEnd] = useState(trip?.endDate ?? '');
  const [home, setHome] = useState(trip?.home.address ?? '');
  const [players, setPlayers] = useState<DraftPlayer[]>(trip?.players ?? [newPlayer(0)]);
  const [busy, setBusy] = useState(false);
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach(u => URL.revokeObjectURL(u)), []);

  const patch = (id: string, p: Partial<DraftPlayer>) => setPlayers(ps => ps.map(x => (x.id === id ? { ...x, ...p } : x)));

  function pickPhoto(id: string, file?: File) {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    previews.current.push(preview);
    patch(id, { file, preview });
  }

  function problem(): string | null {
    if (!dest.trim()) return 'Add a destination.';
    if (!start || !end) return 'Pick the first and last day.';
    if (end < start) return "The last day can't be before the first day.";
    if (!home.trim()) return 'Add your home base address.';
    if (!players.some(p => p.name.trim())) return 'Add at least one player name.';
    return null;
  }

  async function save() {
    const msg = problem();
    if (msg) { toast(msg); return; }
    setBusy(true);
    try {
      let homeBase = trip?.home;
      if (!homeBase || homeBase.address !== home.trim()) {
        const hit = await geocode(home.trim(), dest.trim());
        if (!hit) { toast("Couldn't find your home base. Check the address and your signal."); return; }
        homeBase = { address: home.trim(), lat: hit.lat, lng: hit.lng };
      }
      const kept = players.filter(p => p.name.trim());
      const base = { destination: dest.trim(), startDate: start, endDate: end, home: homeBase };
      // New trip: the store makes player ids and colours. Edit: keep full Player objects.
      let ids = kept.map(p => p.id);
      if (trip) {
        await store.updateTrip({ ...base, players: kept.map(({ file: _file, preview: _preview, ...p }) => ({ ...p, name: p.name.trim() })) });
      } else {
        const created = await store.createTrip({ ...base, players: kept.map(p => ({ name: p.name.trim() })) });
        ids = created.players.map(p => p.id);
      }
      for (const [i, p] of kept.entries()) if (p.file) await store.setAvatar(ids[i], p.file);
      onDone();
    } catch {
      toast("Couldn't save the trip. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function restore(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      await importBackup(file); // saved straight to storage; reload picks it up
      onRestored();
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : "That file isn't a TripUs backup.");
    }
  }

  return (
    <Page>
      {onBack
        ? <><IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
            <h1 className="m-0 font-display text-3xl font-semibold text-navy">Trip settings</h1></>
        : <div className="flex flex-col gap-1.5 pt-6">
            <h1 className="m-0 font-hand text-5xl text-navy">TripUs</h1>
            <p className="m-0 text-muted">Plan it like a quest. Keep it like a scrapbook.</p>
          </div>}
      {!onBack && <InstallHint />}

      <div className="flex flex-col gap-3.5 rounded-[20px] bg-white p-[18px] shadow-card">
        <label className={LABEL}>Destination
          <input className={INPUT} value={dest} onChange={e => setDest(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <label className={LABEL}>First day
            <input type="date" className={INPUT} value={start} onChange={e => setStart(e.target.value)} />
          </label>
          <label className={LABEL}>Last day
            <input type="date" className={INPUT} value={end} min={start || undefined} onChange={e => setEnd(e.target.value)} />
          </label>
        </div>
        <label className={LABEL}>Home base
          <input className={INPUT} value={home} placeholder="Hotel or Airbnb address" onChange={e => setHome(e.target.value)} />
        </label>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="m-0 font-display text-[22px] font-semibold">Players</h2>
        <p className="m-0 text-sm text-muted">Tap a circle to add a profile picture.</p>
        {players.map((p, i) => {
          const label = p.name.trim() || `Player ${i + 1}`;
          return (
            <div key={p.id} className="flex items-center gap-3.5 rounded-[20px] bg-white py-3 pr-3 pl-3.5 shadow-card">
              <label className="relative cursor-pointer">
                <Avatar player={p} size="lg" src={p.preview} empty={<CameraIcon width={26} height={26} />} />
                <input type="file" accept="image/*" aria-label={`Profile picture for ${label}`}
                  className="absolute size-px opacity-0" onChange={e => pickPhoto(p.id, e.target.files?.[0])} />
              </label>
              <label className="flex flex-1 flex-col gap-1 text-xs font-bold text-muted">Name
                <input className={`${INPUT} h-11 rounded-xl`} value={p.name} placeholder="Player name"
                  onChange={e => patch(p.id, { name: e.target.value })} />
              </label>
              {players.length > 1 && (
                <button type="button" aria-label={`Remove ${label}`} className="flex size-11 flex-none items-center justify-center text-muted"
                  onClick={() => setPlayers(ps => ps.filter(x => x.id !== p.id))}>
                  <CloseIcon />
                </button>
              )}
            </div>
          );
        })}
        <Button variant="secondary" onClick={() => setPlayers(ps => [...ps, newPlayer(ps.length)])}>+ Add player</Button>
      </section>

      {onBack && (
        <section className="flex flex-col gap-3">
          <h2 className="m-0 font-display text-[22px] font-semibold">Theme</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {([['classic', 'Classic'], ['christmas', 'Christmas']] as [ThemeName, string][]).map(([name, label]) => (
              <button key={name} type="button" aria-pressed={theme === name} onClick={() => setTheme(name)}
                className={`h-12 rounded-full font-display text-base font-semibold ${theme === name ? 'bg-ink text-white' : 'bg-white text-ink shadow-[inset_0_0_0_2px_var(--color-line)]'}`}>
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      <Button onClick={save} disabled={busy} className="mt-1">
        {onBack ? 'Save changes' : <>Start the quest <ChevronRightIcon /></>}
      </Button>
      {!onBack && (
        <label className="relative min-h-11 cursor-pointer self-center text-sm font-bold text-navy underline">
          Restore from backup
          <input type="file" accept="application/json,.json" aria-label="Restore from backup" className="absolute size-px opacity-0"
            onChange={e => restore(e.currentTarget)} />
        </label>
      )}
    </Page>
  );
}
