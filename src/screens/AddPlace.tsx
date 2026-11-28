import { useState } from 'react';
import { geocode } from '../geo/geocode';
import { PinPicker } from '../map/PinPicker';
import type { Category, LatLng, Place } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { ChevronLeftIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { DaySelect } from './DaySelect';
import type { Store, Toast } from './types';

type Props = { store: Store; defaultCategory: Category; defaultDay?: number; onDone: (place: Place) => void; onBack: () => void; toast: Toast };

const INPUT = 'rounded-[14px] border-2 border-line bg-white px-3.5 text-base font-normal text-ink';
const LABEL = 'flex flex-col gap-1.5 text-sm font-bold';
const ON = 'bg-ink text-white';
const OFF = 'bg-white text-ink shadow-[inset_0_0_0_2px_#EFE4E3]';

export function AddPlace({ store, defaultCategory, defaultDay, onDone, onBack, toast }: Props) {
  const trip = store.trip!;
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [address, setAddress] = useState('');
  const [plannedDay, setPlannedDay] = useState(defaultDay);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [missed, setMissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const homeSpot = { lat: trip.home.lat, lng: trip.home.lng };

  async function lookUp() {
    if (!name.trim()) { toast('Give the place a name first.'); return; }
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
      const place = await store.addPlace({ category, name: name.trim(), note: note.trim(), address: address.trim(), lat: pin.lat, lng: pin.lng, plannedDay });
      onDone(place);
    } catch {
      toast("Couldn't save that. Try again.");
      setBusy(false);
    }
  }

  if (pin) {
    return (
      <Page>
        <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
        <h1 className="m-0 font-display text-3xl font-semibold">Is the pin right?</h1>
        <p className="m-0 text-sm text-muted">
          {missed ? "Couldn't find that address — drag the pin to the right spot." : "Drag the pin if it's a little off."}
        </p>
        <PinPicker value={pin} onChange={setPin} className="h-80 overflow-hidden rounded-3xl" />
        <Button onClick={save} disabled={busy}>Save place</Button>
        <button type="button" onClick={() => setPin(null)}
          className="min-h-11 self-center border-0 bg-transparent text-sm font-bold text-taupe underline">Change details</button>
      </Page>
    );
  }

  return (
    <Page>
      <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
      <h1 className="m-0 font-display text-3xl font-semibold">Add a place</h1>
      <div className="grid grid-cols-2 gap-2.5">
        {(['visit', 'eat'] as const).map(c => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
            className={`h-12 rounded-full font-display text-base font-semibold ${category === c ? ON : OFF}`}>
            {c === 'visit' ? 'Place to visit' : 'Place to eat & drink'}
          </button>
        ))}
      </div>
      <label className={LABEL}>Name
        <input className={`${INPUT} h-12`} value={name} placeholder="e.g. Tempelhofer Feld" onChange={e => setName(e.target.value)} />
      </label>
      <label className={LABEL}>Note
        <textarea className={`${INPUT} resize-none py-3`} rows={3} value={note} placeholder="Why go, what to order, when to arrive"
          onChange={e => setNote(e.target.value)} />
      </label>
      <label className={LABEL}>Address
        <input className={`${INPUT} h-12`} value={address} placeholder="Street, postcode, city" onChange={e => setAddress(e.target.value)} />
      </label>
      <DaySelect trip={trip} label="Day" value={plannedDay} onChange={setPlannedDay} />
      <p className="m-0 text-sm text-muted">We'll pin it on the map from the address. If it lands in the wrong spot, you can drag the pin.</p>
      <Button onClick={lookUp} disabled={busy}>Add to map</Button>
    </Page>
  );
}
