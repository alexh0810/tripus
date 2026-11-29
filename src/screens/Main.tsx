import type { ReactNode } from 'react';
import { TripMap } from '../map/TripMap';
import { currentDay, dayNumber, nearbyFor, placesForDay, plannedDayOf, tripDayCount } from '../model/rules';
import type { Category, DayFilter, Place, Trip } from '../model/types';
import { Button, IconButton } from '../ui/Button';
import { BookIcon, CheckIcon, ChevronRightIcon, EatIcon, ListIcon, SlidersIcon, VisitIcon } from '../ui/icons';
import { InstallHint } from '../ui/InstallHint';
import { Sheet } from '../ui/Sheet';
import { Nearby } from './Nearby';
import type { Store } from './types';

type Props = {
  store: Store;
  onPlan: (id: string, day: number) => void;
  hidden?: boolean;
  tab: Category;
  onTab: (c: Category) => void;
  day: DayFilter;
  onDay: (d: DayFilter) => void;
  onOpenPlace: (id: string) => void;
  onToggle: (id: string) => void;
  onAdd: () => void;
  onRecap: () => void;
  onItinerary: () => void;
  onEditTrip: () => void;
};

export function Main({ store, onPlan, hidden, tab, onTab, day, onDay, onOpenPlace, onToggle, onAdd, onRecap, onItinerary, onEditTrip }: Props) {
  const trip = store.trip!;
  const { planned, anyDay } = placesForDay({ ...trip, places: trip.places.filter(p => p.category === tab) }, day);
  const today = currentDay(trip);
  const days: DayFilter[] = ['all', ...Array.from({ length: tripDayCount(trip) }, (_, i) => i + 1)];
  const row = (p: Place) => <PlaceRow key={p.id} trip={trip} place={p} showPlan={day === 'all'} onToggle={onToggle} onOpen={onOpenPlace} />;
  const count = (c: Category) => trip.places.filter(p => p.category === c).length;

  const tabs = (
    <div className="flex gap-2 px-5 pt-1">
      <TabButton active={tab === 'visit'} onClick={() => onTab('visit')}><VisitIcon width={18} height={18} />Visit ({count('visit')})</TabButton>
      <TabButton active={tab === 'eat'} onClick={() => onTab('eat')}><EatIcon width={18} height={18} />Eat &amp; Drink ({count('eat')})</TabButton>
    </div>
  );
  const header = (
    <>
      {tabs}
      <div className="flex gap-1.5 overflow-x-auto px-5 pt-2 pb-1 [scrollbar-width:none]">
        {days.map(d => (
          <button key={d} type="button" aria-pressed={day === d} onClick={() => onDay(d)}
            className={`h-8 flex-none rounded-full px-3 text-sm font-bold ${day === d ? 'bg-navy text-white' : 'bg-white text-ink shadow-[inset_0_0_0_2px_var(--color-line)]'}`}>
            {d === 'all' ? 'All' : `Day ${d}`}
          </button>
        ))}
      </div>
    </>
  );
  const empty = planned.length + anyDay.length === 0;

  return (
    <div className="fixed inset-0 overflow-hidden bg-cream" style={{ visibility: hidden ? 'hidden' : undefined }}>
      <TripMap trip={trip} focusDay={day} onOpenPlace={onOpenPlace} className="absolute inset-0" />
      <header className="absolute inset-x-4 top-[max(1rem,env(safe-area-inset-top))] flex items-start justify-between gap-2">
        <div className="flex flex-col items-start gap-2">
          <h1 className="m-0 rounded-full bg-white px-4 py-2 font-display text-xl font-semibold shadow-card">TripUs {trip.destination}</h1>
          <button type="button" onClick={() => onDay(today)}
            className="m-0 rounded-full border-0 bg-peach px-4 py-2 font-display text-[15px] font-semibold text-ink shadow-pop-peach">
            Day {today} of {tripDayCount(trip)}
          </button>
        </div>
        <div className="flex gap-2">
          <IconButton label="Open itinerary" onClick={onItinerary}><ListIcon /></IconButton>
          <IconButton label="Edit trip" onClick={onEditTrip}><SlidersIcon /></IconButton>
          <IconButton label="Open recap" onClick={onRecap}><BookIcon /></IconButton>
        </div>
      </header>
      <Sheet header={header}>
        <InstallHint />
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">{planned.map(row)}</ul>
        {day !== 'all' && <Nearby day={day} items={nearbyFor(trip, day).filter(s => s.place.category === tab)} onPlan={onPlan} />}
        {anyDay.length > 0 && <>
          <h2 className="m-0 mt-1 text-[13px] font-bold tracking-wide text-muted uppercase">Any day</h2>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">{anyDay.map(row)}</ul>
        </>}
        {empty && <p className="my-3 text-center text-muted">
          {day === 'all' ? 'Nothing here yet. Add your first place.' : `Nothing planned for Day ${day} yet.`}
        </p>}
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

function PlaceRow({ trip, place, showPlan, onToggle, onOpen }: { trip: Trip; place: Place; showPlan: boolean; onToggle: (id: string) => void; onOpen: (id: string) => void }) {
  const reached = place.reachedAt != null;
  const n = place.photoIds.length;
  const plan = showPlan ? plannedDayOf(trip, place) : undefined;
  const sub = reached ? `Day ${dayNumber(trip, place.reachedAt!)} · ${n} ${n === 1 ? 'photo' : 'photos'}`
    : [plan && `Day ${plan}`, place.address].filter(Boolean).join(' · ');
  return (
    <li className="flex items-center gap-0.5 rounded-2xl bg-white py-1 pr-2.5 pl-1 shadow-card">
      <button type="button" aria-label={`${reached ? 'Mark as not visited' : 'Mark as reached'}: ${place.name}`}
        onClick={() => onToggle(place.id)} className="flex size-11 flex-none items-center justify-center">
        {reached
          ? <span className="flex size-[26px] items-center justify-center rounded-[9px] bg-navy text-white"><CheckIcon width={16} height={16} /></span>
          : <span className="size-[26px] rounded-[9px] border-[3px] border-check-off" />}
      </button>
      <button type="button" onClick={() => onOpen(place.id)}
        className="flex min-h-13 min-w-0 flex-1 flex-col justify-center gap-0.5 border-0 bg-transparent py-1.5 text-left text-ink">
        <span className="font-bold">{place.name}</span>
        <span className="truncate text-[13px] text-muted">{sub}</span>
      </button>
      <ChevronRightIcon width={18} height={18} className="flex-none text-[#8E8E99]" />
    </li>
  );
}
