import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeStore } from '../test/fakeStore';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { Itinerary } from './Itinerary';

const trip = makeTrip({
  places: [
    makePlace({ id: 'tor', name: 'Brandenburger Tor', note: 'Go at sunset', reachedAt: at('2026-12-05', '18:00'), createdAt: 1 }),
    makePlace({ id: 'curry', name: 'Curry 36', category: 'eat', note: 'Bring cash', address: 'Mehringdamm 36, 10961 Berlin', plannedDay: 1, createdAt: 2 }),
    makePlace({ id: 'wall', name: 'East Side Gallery', address: 'Mühlenstraße 3', createdAt: 3 }),
  ],
});

function setup() {
  const props = { store: fakeStore(trip), onBack: vi.fn(), onOpenPlace: vi.fn(), onAdd: vi.fn(), toast: vi.fn() };
  render(<Itinerary {...props} />);
  return props;
}
const section = (name: RegExp) => screen.getByRole('heading', { name }).closest('section')!;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-05T15:00:00'));
});
afterEach(() => vi.useRealTimers());

describe('Itinerary', () => {
  it('lists every day with its date, then any day', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Itinerary' })).toBeInTheDocument();
    expect(screen.getByText('Berlin · Sat 5 Dec – Thu 10 Dec')).toBeInTheDocument();
    const days = screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent);
    expect(days).toEqual(['Day 1Sat 5 DecToday', 'Day 2Sun 6 Dec', 'Day 3Mon 7 Dec', 'Day 4Tue 8 Dec', 'Day 5Wed 9 Dec', 'Day 6Thu 10 Dec', 'Any day']);
  });

  it('shows visits and food together with note and address', () => {
    setup();
    const day1 = within(section(/^Day 1/));
    expect(day1.getAllByRole('button', { name: /^(Brandenburger Tor|Curry 36)/ }).map(b => b.textContent?.slice(0, 8))).toEqual(['Brandenb', 'Curry 36']);
    expect(day1.getByText('Bring cash')).toBeInTheDocument();
    expect(day1.getByText('Mehringdamm 36, 10961 Berlin')).toBeInTheDocument();
    expect(day1.getByText('Reached')).toBeInTheDocument();
    expect(day1.queryByLabelText('Day for Brandenburger Tor')).toBeNull();
    expect(within(section(/^Any day/)).getByText('East Side Gallery')).toBeInTheDocument();
  });

  it('moves a place to another day', async () => {
    const props = setup();
    await userEvent.selectOptions(screen.getByLabelText('Day for East Side Gallery'), 'Day 3');
    expect(props.store.updatePlace).toHaveBeenCalledWith('wall', { plannedDay: 3 });
    await userEvent.selectOptions(screen.getByLabelText('Day for Curry 36'), 'Any day');
    expect(props.store.updatePlace).toHaveBeenLastCalledWith('curry', { plannedDay: undefined });
  });

  it('opens a place, adds to an empty day and goes back', async () => {
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: /^Curry 36/ }));
    expect(props.onOpenPlace).toHaveBeenCalledWith('curry');
    expect(within(section(/^Day 2/)).getByText('Nothing planned yet')).toBeInTheDocument();
    await userEvent.click(within(section(/^Day 2/)).getByRole('button', { name: '+ Add place' }));
    expect(props.onAdd).toHaveBeenCalledWith(2);
    await userEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    expect(props.onBack).toHaveBeenCalled();
  });

  it('suggests nearby any-day places under a day and plans them in one tap', async () => {
    const props = setup();
    const nearby = screen.getByRole('group', { name: 'Nearby for Day 1' });
    expect(within(nearby).getByText('East Side Gallery')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Nearby for Day 2' })).not.toBeInTheDocument();
    await userEvent.click(within(nearby).getByRole('button', { name: 'Add East Side Gallery to Day 1' }));
    expect(props.store.updatePlace).toHaveBeenCalledWith('wall', { plannedDay: 1 });
  });

  it('gives unreached places a drag handle and reached ones none', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Drag Curry 36' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Drag East Side Gallery' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Drag Brandenburger Tor' })).not.toBeInTheDocument();
  });
});

