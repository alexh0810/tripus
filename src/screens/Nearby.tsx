import type { nearbyFor } from '../model/rules';

type Props = { day: number; items: ReturnType<typeof nearbyFor>; onPlan: (id: string, day: number) => void };

const fmt = (km: number) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toFixed(1)} km`);

export function Nearby({ day, items, onPlan }: Props) {
  if (items.length === 0) return null;
  return (
    <div aria-label={`Nearby for Day ${day}`} role="group" className="flex flex-col gap-1.5 rounded-2xl bg-visit-tint/60 px-3 py-2.5">
      <h3 className="m-0 text-[13px] font-bold tracking-wide text-muted uppercase">Nearby on your list</h3>
      {items.map(({ place, from, km }) => (
        <div key={place.id} className="flex items-center gap-2">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-bold">{place.name}</span>
            <span className="truncate text-[13px] text-muted">{fmt(km)} from {from.name}</span>
          </span>
          <button type="button" aria-label={`Add ${place.name} to Day ${day}`} onClick={() => onPlan(place.id, day)}
            className="h-9 flex-none rounded-full border-0 bg-navy px-3 text-[13px] font-bold text-white">+ Day {day}</button>
        </div>
      ))}
    </div>
  );
}
