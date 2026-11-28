import { describe, expect, it } from 'vitest';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { recapDays } from './recapDays';

describe('recapDays', () => {
  it('groups reached places by day in reached order with stop numbers', () => {
    const trip = makeTrip({
      places: [
        makePlace({ id: 'late', name: 'Reichstag', reachedAt: at('2026-12-06', '18:00') }),
        makePlace({ id: 'first', name: 'Tor', reachedAt: at('2026-12-05', '10:00') }),
        makePlace({ id: 'never', name: 'Curry 36' }),
        makePlace({ id: 'early', name: 'Museumsinsel', reachedAt: at('2026-12-06', '09:00') }),
      ],
    });
    const days = recapDays(trip);
    expect(days.map(d => [d.day, d.date])).toEqual([[1, 'Sat 5 Dec'], [2, 'Sun 6 Dec']]);
    expect(days[1].places.map(p => [p.id, p.stop])).toEqual([['early', 2], ['late', 3]]);
    expect(days[0].places.map(p => [p.id, p.stop])).toEqual([['first', 1]]);
  });

  it('is empty with no reached places', () => {
    expect(recapDays(makeTrip({ places: [makePlace({ id: 'a', name: 'A' })] }))).toEqual([]);
  });
});
