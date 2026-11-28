import type { Trip } from '../model/types';

const localDate = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function dateOfDay(trip: Trip, day: number): string {
  const d = localDate(trip.startDate);
  d.setDate(d.getDate() + day - 1);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
}

export const shortDate = (ymd: string) => localDate(ymd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
