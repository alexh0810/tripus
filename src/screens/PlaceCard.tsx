import { useEffect, useState } from 'react';
import { dayNumber, mapsUrl, plannedDayOf } from '../model/rules';
import { MEMORY_MAX } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { CameraIcon, CheckIcon, ChevronLeftIcon, CloseIcon, EditIcon, ExternalIcon, LocationIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { Polaroid } from '../ui/Polaroid';
import { dateOfDay } from './dates';
import { DaySelect } from './DaySelect';
import type { Store, Toast } from './types';

type Props = { store: Store; placeId: string; onBack: () => void; onEdit: (id: string) => void; onToggle: (id: string) => void; toast: Toast };

export function PlaceCard({ store, placeId, onBack, onEdit, onToggle, toast }: Props) {
  const trip = store.trip!;
  const place = trip.places.find(p => p.id === placeId);
  const [memory, setMemory] = useState(place?.memory ?? '');
  useEffect(() => { if (!place) onBack(); }, [place, onBack]);
  if (!place) return null;

  const reached = place.reachedAt != null;
  const day = reached ? dayNumber(trip, place.reachedAt!) : 0;
  const isVisit = place.category === 'visit';

  async function addPhotos(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    if (store.storageWarning && !window.confirm('Your phone is almost out of space. Add these photos anyway?')) return;
    try { await store.addPhotos(place!.id, files); }
    catch { toast("Couldn't save that photo. Try again."); }
  }

  function changeMemory(text: string) {
    const v = text.slice(0, MEMORY_MAX);
    setMemory(v);
    store.setMemory(place!.id, v).catch(() => toast("Couldn't save the note. Try again."));
  }

  async function deletePhoto(photoId: string) {
    if (!window.confirm('Delete this photo?')) return;
    try { await store.deletePhoto(place!.id, photoId); }
    catch { toast("Couldn't delete that photo. Try again."); }
  }

  async function remove() {
    if (!window.confirm(`Remove ${place!.name} and its photos?`)) return;
    try { await store.deletePlace(place!.id); onBack(); }
    catch { toast("Couldn't remove that place. Try again."); }
  }

  return (
    <Page>
      <div className="flex justify-between">
        <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
        <IconButton label="Edit place" onClick={() => onEdit(place.id)}><EditIcon /></IconButton>
      </div>
      <div className="flex flex-col items-start gap-2">
        {isVisit
          ? <span className="rounded-full bg-visit-tint px-3 py-0.5 text-[13px] font-bold text-navy">Place to visit</span>
          : <span className="rounded-full bg-eat-tint px-3 py-0.5 text-[13px] font-bold text-eat-ink">Place to eat &amp; drink</span>}
        <h1 className="m-0 font-display text-3xl leading-tight font-semibold">{place.name}</h1>
      </div>
      {place.note && <p className="m-0 leading-normal">{place.note}</p>}
      <div className="flex items-start gap-2 text-[15px] text-muted">
        <LocationIcon className="flex-none" /><span>{place.address}</span>
      </div>
      <Button variant="maps" href={mapsUrl(place)}>Open in Google Maps <ExternalIcon width={18} height={18} /></Button>

      <div className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-card">
        {reached ? (
          <>
            <div className="flex items-center gap-3">
              <span className="flex size-9 flex-none items-center justify-center rounded-full bg-navy text-white"><CheckIcon /></span>
              <div className="flex-1">
                <div className="font-display text-lg font-semibold">Reached on Day {day}</div>
                <div className="text-[13px] text-muted">{dateOfDay(trip, day)}</div>
              </div>
            </div>
            <button type="button" onClick={() => onToggle(place.id)}
              className="min-h-11 self-start border-0 bg-transparent p-0 text-sm font-bold text-navy underline">Mark as not visited</button>
          </>
        ) : (
          <>
            <DaySelect trip={trip} label="Planned for" value={plannedDayOf(trip, place)}
              onChange={d => store.updatePlace(place.id, { plannedDay: d }).catch(() => toast("Couldn't save that. Try again."))} />
            <div className="text-[15px] text-muted">Not reached yet. Tap when the group gets here.</div>
            <Button className="h-13 text-[17px]" onClick={() => onToggle(place.id)}>We're here!</Button>
          </>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="m-0 font-display text-[22px] font-semibold">
          Memories <span className="text-[15px] font-medium text-muted">· {place.photoIds.length}</span>
        </h2>
        <div className="grid grid-cols-3 gap-3.5">
          {place.photoIds.map((id, i) => (
            <div key={id} className="relative">
              <Polaroid photoId={id} alt={`Photo at ${place.name}`} index={i} />
              <button type="button" aria-label={`Delete photo ${i + 1}`} onClick={() => deletePhoto(id)}
                className="absolute -top-3 -right-3 flex size-11 items-center justify-center border-0 bg-transparent p-0">
                <span className="flex size-7 items-center justify-center rounded-full bg-white text-ink shadow-photo"><CloseIcon width={14} height={14} /></span>
              </button>
            </div>
          ))}
          <label className="relative flex h-[107px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-dash text-[13px] font-bold text-muted">
            <CameraIcon width={26} height={26} />
            Add photos
            <input type="file" accept="image/*" multiple aria-label="Add photos" className="absolute size-px opacity-0"
              onChange={e => addPhotos(e.currentTarget)} />
          </label>
        </div>
        {reached ? (
          <div className="flex flex-col gap-1.5">
            <label className="flex flex-col gap-1.5 text-sm font-bold">Memory note
              <textarea value={memory} maxLength={MEMORY_MAX} rows={3} onChange={e => changeMemory(e.target.value)}
                placeholder="What made this moment? A taste, a laugh, a view."
                className="resize-none rounded-[14px] border-2 border-line bg-white px-3.5 py-3 text-base leading-snug font-normal text-ink italic" />
            </label>
            <span className="self-end text-xs text-muted">{memory.length}/{MEMORY_MAX}</span>
          </div>
        ) : (
          <p className="m-0 text-sm text-muted">Once you get here, you can write a short memory note.</p>
        )}
      </section>

      <button type="button" onClick={remove}
        className="mt-4 min-h-11 self-center border-0 bg-transparent text-sm font-bold text-muted underline">Remove place</button>
    </Page>
  );
}
