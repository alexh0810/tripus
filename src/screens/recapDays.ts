import { dayNumber, reachedInOrder } from '../model/rules';
import type { Place, Trip } from '../model/types';
import { dateOfDay } from './dates';

export type RecapDay = { day: number; date: string; places: (Place & { stop: number })[] };

export function recapDays(trip: Trip): RecapDay[] {
  const reached = reachedInOrder(trip.places);
  const days: RecapDay[] = [];
  reached.forEach((p, i) => {
    const day = dayNumber(trip, p.reachedAt!);
    let group = days.find(d => d.day === day);
    if (!group) {
      group = { day, date: dateOfDay(trip, day), places: [] };
      days.push(group);
    }
    group.places.push({ ...p, stop: i + 1 });
  });
  return days.sort((a, b) => a.day - b.day);
}
