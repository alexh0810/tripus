import { defaultDayFilter, itinerary, nearbyFor, plannedDayOf, tripDayCount } from '../model/rules';
import type { Place, Trip } from '../model/types';
import { IconButton } from '../ui/Button';
import { CheckIcon, ChevronLeftIcon, EatIcon, LocationIcon, VisitIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { dateOfDay } from './dates';
import { Nearby } from './Nearby';
import type { Store, Toast } from './types';

type Props = { store: Store; onBack: () => void; onOpenPlace: (id: string) => void; onAdd: (day: number) => void; toast: Toast };

export function Itinerary({ store, onBack, onOpenPlace, onAdd, toast }: Props) {
  const trip = store.trip!;
  const { days, anyDay } = itinerary(trip);
  const today = defaultDayFilter(trip);
  const move = (id: string, day: number | undefined) =>
    store.updatePlace(id, { plannedDay: day }).catch(() => toast("Couldn't save that. Try again."));
  const row = (p: Place) => <Stop key={p.id} trip={trip} place={p} onOpen={onOpenPlace} onMove={move} />;

  return (
    <Page>
      <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
      <div>
        <h1 className="m-0 font-display text-3xl leading-tight font-semibold">Itinerary</h1>
        <p className="m-0 mt-0.5 text-sm text-muted">
          {trip.destination} · {dateOfDay(trip, 1)} – {dateOfDay(trip, tripDayCount(trip))}
        </p>
      </div>
      {days.map(({ day, places }) => (
        <section key={day} className="flex flex-col gap-2.5">
          <h2 className="m-0 flex items-center gap-2 font-display text-lg font-semibold">
            Day {day}<span className="font-body text-[13px] font-normal text-muted">{dateOfDay(trip, day)}</span>
            {today === day && <span className="ml-auto rounded-full bg-peach px-2.5 py-0.5 text-xs shadow-pop-peach">Today</span>}
          </h2>
          {places.map(row)}
          {places.length === 0 && (
            <div className="flex items-center justify-between rounded-2xl border-2 border-dashed border-dash px-3.5 py-2">
              <span className="text-sm text-muted">Nothing planned yet</span>
              <button type="button" onClick={() => onAdd(day)}
                className="min-h-11 border-0 bg-transparent p-0 text-sm font-bold text-navy underline">+ Add place</button>
            </div>
          )}
          <Nearby day={day} items={nearbyFor(trip, day)} onPlan={move} />
        </section>
      ))}
      {anyDay.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h2 className="m-0 font-display text-lg font-semibold">Any day</h2>
          {anyDay.map(row)}
        </section>
      )}
    </Page>
  );
}

type StopProps = { trip: Trip; place: Place; onOpen: (id: string) => void; onMove: (id: string, day: number | undefined) => void };

function Stop({ trip, place, onOpen, onMove }: StopProps) {
  const reached = place.reachedAt != null;
  const visit = place.category === 'visit';
  const Icon = visit ? VisitIcon : EatIcon;
  return (
    <div className="relative rounded-2xl bg-white px-3 py-2.5 shadow-card">
      <button type="button" onClick={() => onOpen(place.id)}
        className="flex w-full items-start gap-2.5 border-0 bg-transparent p-0 text-left text-ink">
        <span className={`flex size-9 flex-none items-center justify-center rounded-full ${visit ? 'bg-visit-tint text-navy' : 'bg-eat-tint text-eat'}`}>
          <Icon width={18} height={18} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
          <span className="flex min-h-7 items-center gap-1.5 pr-24 font-bold">
            {place.name}
            {reached && <span className="flex size-5 flex-none items-center justify-center rounded-md bg-navy text-white"><CheckIcon width={13} height={13} /></span>}
          </span>
          {place.note && <span className="text-sm leading-snug">{place.note}</span>}
          {place.address && <span className="flex items-center gap-1 text-[13px] text-muted"><LocationIcon width={14} height={14} className="flex-none" />{place.address}</span>}
        </span>
      </button>
      {reached ? <span className="absolute top-2.5 right-3 flex h-9 items-center text-[13px] font-bold text-navy">Reached</span> : (
        <select aria-label={`Day for ${place.name}`} value={plannedDayOf(trip, place) ?? ''}
          onChange={e => onMove(place.id, e.target.value ? Number(e.target.value) : undefined)}
          className="absolute top-2.5 right-3 h-9 rounded-full border-2 border-line bg-white px-3 text-[13px] font-bold text-ink">
          <option value="">Any day</option>
          {Array.from({ length: tripDayCount(trip) }, (_, i) => <option key={i} value={i + 1}>Day {i + 1}</option>)}
        </select>
      )}
    </div>
  );
}
