import { useState, type ReactNode } from 'react';
import {
  closestCorners, DndContext, KeyboardSensor, PointerSensor, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent, type UniqueIdentifier,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { defaultDayFilter, itinerary, nearbyFor, plannedDayOf, tripDayCount } from '../model/rules';
import type { Place, Trip } from '../model/types';
import { IconButton } from '../ui/Button';
import { CheckIcon, ChevronLeftIcon, EatIcon, GripIcon, LocationIcon, VisitIcon } from '../ui/icons';
import { Page } from '../ui/Page';
import { dateOfDay } from './dates';
import { Nearby } from './Nearby';
import type { Store, Toast } from './types';

type Props = { store: Store; onBack: () => void; onOpenPlace: (id: string) => void; onAdd: (day: number) => void; toast: Toast };
type Lists = Record<string, string[]>; // 'day-1' … 'any' → place ids in order

const ANY = 'any';
const keyOf = (day: number) => `day-${day}`;
const dayOfKey = (key: string) => (key === ANY ? undefined : Number(key.slice(4)));
const listOf = (lists: Lists, id: UniqueIdentifier) =>
  String(id) in lists ? String(id) : Object.keys(lists).find(k => lists[k].includes(String(id)));

export function Itinerary({ store, onBack, onOpenPlace, onAdd, toast }: Props) {
  const trip = store.trip!;
  const { days, anyDay } = itinerary(trip);
  const today = defaultDayFilter(trip);
  const byId = new Map(trip.places.map(p => [p.id, p]));
  const saved: Lists = Object.fromEntries([...days.map(d => [keyOf(d.day), d.places.map(p => p.id)]), [ANY, anyDay.map(p => p.id)]]);
  const [dragging, setDragging] = useState<Lists | null>(null);
  const lists = dragging ?? saved;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const fail = () => toast("Couldn't save that. Try again.");
  const move = (id: string, day: number | undefined) => store.updatePlace(id, { plannedDay: day }).catch(fail);

  // While dragging, a card that crosses into another day moves into that day's list.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    setDragging(l => {
      const cur = l ?? saved;
      const from = listOf(cur, active.id), to = listOf(cur, over.id);
      if (!from || !to || from === to) return cur;
      const dst = [...cur[to]];
      const at = dst.indexOf(String(over.id));
      dst.splice(at < 0 ? dst.length : at, 0, String(active.id));
      return { ...cur, [from]: cur[from].filter(x => x !== active.id), [to]: dst };
    });
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const cur = lists;
    setDragging(null);
    const to = over && listOf(cur, over.id);
    if (!to) return;
    const ids = cur[to];
    const ordered = arrayMove(ids, ids.indexOf(String(active.id)), over.id in cur ? ids.length - 1 : ids.indexOf(String(over.id)));
    store.arrange(dayOfKey(to), ordered).catch(fail);
  };

  const cards = (key: string) => lists[key].map(id => byId.get(id)).filter((p): p is Place => p != null)
    .map(p => <Stop key={p.id} trip={trip} place={p} onOpen={onOpenPlace} onMove={move} />);

  return (
    <Page>
      <IconButton label="Back to map" onClick={onBack}><ChevronLeftIcon /></IconButton>
      <div>
        <h1 className="m-0 font-display text-3xl leading-tight font-semibold">Itinerary</h1>
        <p className="m-0 mt-0.5 text-sm text-muted">
          {trip.destination} · {dateOfDay(trip, 1)} – {dateOfDay(trip, tripDayCount(trip))}
        </p>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCorners}
        onDragStart={() => setDragging(saved)} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
        {days.map(({ day }) => (
          <DayList key={day} id={keyOf(day)} ids={lists[keyOf(day)]}>
            <h2 className="m-0 flex items-center gap-2 font-display text-lg font-semibold">
              Day {day}<span className="font-body text-[13px] font-normal text-muted">{dateOfDay(trip, day)}</span>
              {today === day && <span className="ml-auto rounded-full bg-peach px-2.5 py-0.5 text-xs shadow-pop-peach">Today</span>}
            </h2>
            {cards(keyOf(day))}
            {lists[keyOf(day)].length === 0 && (
              <div className="flex items-center justify-between rounded-2xl border-2 border-dashed border-dash px-3.5 py-2">
                <span className="text-sm text-muted">{dragging ? 'Drop here' : 'Nothing planned yet'}</span>
                {!dragging && <button type="button" onClick={() => onAdd(day)}
                  className="min-h-11 border-0 bg-transparent p-0 text-sm font-bold text-navy underline">+ Add place</button>}
              </div>
            )}
            {!dragging && <Nearby day={day} items={nearbyFor(trip, day)} onPlan={move} />}
          </DayList>
        ))}
        {(lists[ANY].length > 0 || dragging) && (
          <DayList id={ANY} ids={lists[ANY]}>
            <h2 className="m-0 font-display text-lg font-semibold">Any day</h2>
            {cards(ANY)}
            {lists[ANY].length === 0 && <div className="rounded-2xl border-2 border-dashed border-dash px-3.5 py-3.5 text-sm text-muted">Drop here</div>}
          </DayList>
        )}
      </DndContext>
    </Page>
  );
}

function DayList({ id, ids, children }: { id: string; ids: string[]; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <SortableContext id={id} items={ids} strategy={verticalListSortingStrategy}>
      <section ref={setNodeRef} className="flex flex-col gap-2.5">{children}</section>
    </SortableContext>
  );
}

type StopProps = { trip: Trip; place: Place; onOpen: (id: string) => void; onMove: (id: string, day: number | undefined) => void };

function Stop({ trip, place, onOpen, onMove }: StopProps) {
  const reached = place.reachedAt != null;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: place.id, disabled: reached });
  const visit = place.category === 'visit';
  const Icon = visit ? VisitIcon : EatIcon;
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative flex items-start rounded-2xl bg-white py-2.5 pr-3 pl-1 shadow-card ${isDragging ? 'z-10 opacity-90 shadow-pop-line' : ''}`}>
      {reached ? <span className="w-7 flex-none" /> : (
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Drag ${place.name}`}
          className="flex h-9 w-7 flex-none cursor-grab touch-none items-center justify-center border-0 bg-transparent p-0 text-muted">
          <GripIcon width={18} height={18} />
        </button>
      )}
      <button type="button" onClick={() => onOpen(place.id)}
        className="flex min-w-0 flex-1 items-start gap-2.5 border-0 bg-transparent p-0 text-left text-ink">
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
