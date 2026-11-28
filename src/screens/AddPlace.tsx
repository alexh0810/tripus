import { useEffect, useState } from 'react';
import { geocode } from '../geo/geocode';
import { searchPlaces, type PlaceHit } from '../geo/searchPlaces';
import { PinPicker } from '../map/PinPicker';
import type { Category, LatLng, Place } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { ChevronLeftIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { DaySelect } from './DaySelect';
import type { Store, Toast } from './types';

type Props = { store: Store; defaultCategory: Category; defaultDay?: number; place?: Place; onDone: (place: Place) => void; onBack: () => void; toast: Toast };

const INPUT = 'rounded-[14px] border-2 border-line bg-white px-3.5 text-base font-normal text-ink';
const LABEL = 'flex flex-col gap-1.5 text-sm font-bold';
const ON = 'bg-ink text-white';
const OFF = 'bg-white text-ink shadow-[inset_0_0_0_2px_var(--color-line)]';

export function AddPlace({ store, defaultCategory, defaultDay, place: editing, onDone, onBack, toast }: Props) {
  const trip = store.trip!;
  const [category, setCategory] = useState<Category>(editing?.category ?? defaultCategory);
  const [name, setName] = useState(editing?.name ?? '');
  const [note, setNote] = useState(editing?.note ?? '');
  const [address, setAddress] = useState(editing?.address ?? '');
  const [plannedDay, setPlannedDay] = useState(editing ? editing.plannedDay : defaultDay);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [missed, setMissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [picked, setPicked] = useState<PlaceHit | null>(editing ?? null);
  const homeSpot = { lat: trip.home.lat, lng: trip.home.lng };

  useEffect(() => {
    const q = name.trim();
    if (q.length < 3 || picked?.name === name) { setHits([]); return; }
    const ctl = new AbortController();
    const t = window.setTimeout(() => {
      searchPlaces(q, { lat: trip.home.lat, lng: trip.home.lng }, ctl.signal).then(h => { if (!ctl.signal.aborted) setHits(h); });
    }, 300);
    return () => { window.clearTimeout(t); ctl.abort(); };
  }, [name, picked, trip.home.lat, trip.home.lng]);

  function pick(hit: PlaceHit) {
    setName(hit.name);
    setAddress(hit.address);
    setPicked(hit);
    setHits([]);
  }

  async function lookUp() {
    if (!name.trim()) { toast('Give the place a name first.'); return; }
    if (picked) { setMissed(false); setPin({ lat: picked.lat, lng: picked.lng }); return; }
    setBusy(true);
    try {
      const hit = await geocode(address.trim() || name.trim(), trip.destination);
      setMissed(!hit);
      setPin(hit ?? homeSpot);
    } catch {
      setMissed(true);
      setPin(homeSpot);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!pin) return;
    setBusy(true);
    try {
      const fields = { category, name: name.trim(), note: note.trim(), address: address.trim(), lat: pin.lat, lng: pin.lng, plannedDay };
      if (editing) {
        await store.updatePlace(editing.id, fields);
        onDone({ ...editing, ...fields });
      } else {
        onDone(await store.addPlace(fields));
      }
    } catch {
      toast("Couldn't save that. Try again.");
      setBusy(false);
    }
  }

  if (pin) {
    return (
      <Page>
        <IconButton label={editing ? 'Back to place' : 'Back to map'} onClick={onBack}><ChevronLeftIcon /></IconButton>
        <h1 className="m-0 font-display text-3xl font-semibold">Is the pin right?</h1>
        <p className="m-0 text-sm text-muted">
          {missed ? "Couldn't find that address — drag the pin to the right spot." : "Drag the pin if it's a little off."}
        </p>
        <PinPicker value={pin} onChange={setPin} className="h-80 overflow-hidden rounded-3xl" />
        <Button onClick={save} disabled={busy}>{editing ? 'Save changes' : 'Save place'}</Button>
        <button type="button" onClick={() => setPin(null)}
          className="min-h-11 self-center border-0 bg-transparent text-sm font-bold text-navy underline">Change details</button>
      </Page>
    );
  }

  return (
    <Page>
      <IconButton label={editing ? 'Back to place' : 'Back to map'} onClick={onBack}><ChevronLeftIcon /></IconButton>
      <h1 className="m-0 font-display text-3xl font-semibold">{editing ? 'Edit place' : 'Add a place'}</h1>
      <div className="grid grid-cols-2 gap-2.5">
        {(['visit', 'eat'] as const).map(c => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
            className={`h-12 rounded-full font-display text-base font-semibold ${category === c ? ON : OFF}`}>
            {c === 'visit' ? 'Place to visit' : 'Place to eat & drink'}
          </button>
        ))}
      </div>
      <label className={LABEL}>Name
        <input className={`${INPUT} h-12`} value={name} placeholder="Search, e.g. Curry 36" autoComplete="off"
          onChange={e => setName(e.target.value)} />
      </label>
      {hits.length > 0 && (
        <ul aria-label="Suggestions" className="-mt-2 m-0 flex list-none flex-col divide-y divide-line overflow-hidden rounded-[14px] border-2 border-line bg-white p-0">
          {hits.map(h => (
            <li key={`${h.lat},${h.lng},${h.name}`}>
              <button type="button" onClick={() => pick(h)}
                className="flex min-h-12 w-full flex-col items-start gap-0.5 border-0 bg-transparent px-3.5 py-2 text-left text-ink">
                <span className="font-bold">{h.name}</span>
                <span className="text-[13px] text-muted">{h.address || h.area}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className={LABEL}>Note
        <textarea className={`${INPUT} resize-none py-3`} rows={3} value={note} placeholder="Why go, what to order, when to arrive"
          onChange={e => setNote(e.target.value)} />
      </label>
      <label className={LABEL}>Address
        <input className={`${INPUT} h-12`} value={address} placeholder="Street, postcode, city"
          onChange={e => { setAddress(e.target.value); setPicked(null); }} />
      </label>
      <DaySelect trip={trip} label="Day" value={plannedDay} onChange={setPlannedDay} />
      <p className="m-0 text-sm text-muted">Pick a suggestion to fill in the address, or type it yourself. You can drag the pin if it lands in the wrong spot.</p>
      <Button onClick={lookUp} disabled={busy}>{editing ? 'Next' : 'Add to map'}</Button>
    </Page>
  );
}
