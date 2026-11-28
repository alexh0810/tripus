import { tripDayCount } from '../model/rules';
import type { Trip } from '../model/types';
import { dateOfDay } from './dates';

type Props = { trip: Trip; label: string; value?: number; onChange: (day: number | undefined) => void };

export function DaySelect({ trip, label, value, onChange }: Props) {
  const days = Array.from({ length: tripDayCount(trip) }, (_, i) => i + 1);
  return (
    <label className="flex flex-col gap-1.5 text-sm font-bold">{label}
      <select value={value ?? ''} onChange={e => onChange(e.target.value ? Number(e.target.value) : undefined)}
        className="h-12 rounded-[14px] border-2 border-line bg-white px-3 text-base font-normal text-ink">
        <option value="">Any day</option>
        {days.map(d => <option key={d} value={d}>Day {d} · {dateOfDay(trip, d)}</option>)}
      </select>
    </label>
  );
}
