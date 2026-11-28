import type { ReactNode } from 'react';
import { TripMap } from '../map/TripMap';
import { currentDay, dayNumber, sortPlaces, tripDayCount } from '../model/rules';
import type { Category, Place, Trip } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { BookIcon, CheckIcon, ChevronRightIcon, EatIcon, SlidersIcon, VisitIcon } from '../ui/icons';
import { InstallHint } from '../ui/InstallHint';
import { Sheet } from '../ui/Sheet';
import type { Store } from './types';

type Props = {
  store: Store;
  hidden?: boolean;
  tab: Category;
  onTab: (c: Category) => void;
  onOpenPlace: (id: string) => void;
  onToggle: (id: string) => void;
  onAdd: () => void;
  onRecap: () => void;
  onEditTrip: () => void;
};

export function Main({ store, hidden, tab, onTab, onOpenPlace, onToggle, onAdd, onRecap, onEditTrip }: Props) {
  const trip = store.trip!;
  const list = sortPlaces(trip.places.filter(p => p.category === tab));
  const count = (c: Category) => trip.places.filter(p => p.category === c).length;

  const tabs = (
    <div className="flex gap-2 px-5 pt-1">
      <TabButton active={tab === 'visit'} onClick={() => onTab('visit')}><VisitIcon width={18} height={18} />Visit ({count('visit')})</TabButton>
      <TabButton active={tab === 'eat'} onClick={() => onTab('eat')}><EatIcon width={18} height={18} />Eat &amp; Drink ({count('eat')})</TabButton>
    </div>
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-cream" style={{ visibility: hidden ? 'hidden' : undefined }}>
      <TripMap trip={trip} onOpenPlace={onOpenPlace} className="absolute inset-0" />
      <header className="absolute inset-x-4 top-[max(1rem,env(safe-area-inset-top))] flex items-start justify-between gap-2">
        <div className="flex flex-col items-start gap-2">
          <h1 className="m-0 rounded-full bg-white px-4 py-2 font-display text-xl font-semibold shadow-card">TripUs {trip.destination}</h1>
          <p className="m-0 rounded-full bg-peach px-4 py-2 font-display text-[15px] font-semibold shadow-pop-peach">
            Day {currentDay(trip)} of {tripDayCount(trip)}
          </p>
        </div>
        <div className="flex gap-2">
          <IconButton label="Edit trip" onClick={onEditTrip}><SlidersIcon /></IconButton>
          <IconButton label="Open recap" onClick={onRecap}><BookIcon /></IconButton>
        </div>
      </header>
      <Sheet header={tabs}>
        <InstallHint />
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {list.map(p => <PlaceRow key={p.id} trip={trip} place={p} onToggle={onToggle} onOpen={onOpenPlace} />)}
        </ul>
        {list.length === 0 && <p className="my-3 text-center text-muted">Nothing here yet. Add your first place.</p>}
        <Button variant="secondary" onClick={onAdd} className="mt-1.5">+ Add place</Button>
      </Sheet>
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`flex h-10 items-center gap-1.5 rounded-full px-4 font-display text-base font-semibold ${active ? 'bg-peach text-ink' : 'bg-transparent text-muted'}`}>
      {children}
    </button>
  );
}

function PlaceRow({ trip, place, onToggle, onOpen }: { trip: Trip; place: Place; onToggle: (id: string) => void; onOpen: (id: string) => void }) {
  const reached = place.reachedAt != null;
  const n = place.photoIds.length;
  const sub = reached ? `Day ${dayNumber(trip, place.reachedAt!)} · ${n} ${n === 1 ? 'photo' : 'photos'}` : place.address;
  return (
    <li className="flex items-center gap-0.5 rounded-2xl bg-white py-1 pr-2.5 pl-1 shadow-card">
      <button type="button" aria-label={`${reached ? 'Mark as not visited' : 'Mark as reached'}: ${place.name}`}
        onClick={() => onToggle(place.id)} className="flex size-11 flex-none items-center justify-center">
        {reached
          ? <span className="flex size-[26px] items-center justify-center rounded-[9px] bg-blue text-white"><CheckIcon width={16} height={16} /></span>
          : <span className="size-[26px] rounded-[9px] border-[3px] border-check-off" />}
      </button>
      <button type="button" onClick={() => onOpen(place.id)}
        className="flex min-h-13 min-w-0 flex-1 flex-col justify-center gap-0.5 border-0 bg-transparent py-1.5 text-left text-ink">
        <span className="font-bold">{place.name}</span>
        <span className="truncate text-[13px] text-muted">{sub}</span>
      </button>
      <ChevronRightIcon width={18} height={18} className="flex-none text-[#8A94A0]" />
    </li>
  );
}
