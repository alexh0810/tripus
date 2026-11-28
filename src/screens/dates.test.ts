import { describe, expect, it } from 'vitest';
import { makeTrip } from '../test/fixtures';
import { dateOfDay, shortDate } from './dates';

const trip = makeTrip(); // 5–10 Dec 2026, 6 days

describe('dates', () => {
  it('dateOfDay and shortDate format in en-GB', () => {
    expect(dateOfDay(trip, 1)).toBe('Sat 5 Dec');
    expect(dateOfDay(trip, 2)).toBe('Sun 6 Dec');
    expect(shortDate('2026-12-10')).toBe('10 Dec');
  });
});
