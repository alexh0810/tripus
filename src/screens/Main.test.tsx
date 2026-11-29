import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category, DayFilter } from '../model/types';
import { fakeStore } from '../test/fakeStore';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { Main } from './Main';

vi.mock('../map/TripMap', () => ({ TripMap: () => null }));

const trip = makeTrip({
  places: [
    makePlace({ id: 'a', name: 'Brandenburger Tor', createdAt: 1 }),
    makePlace({ id: 'b', name: 'Museumsinsel', createdAt: 2, reachedAt: at('2026-12-05', '10:00'), photoIds: ['x'] }),
    makePlace({ id: 'c', name: 'East Side Gallery', createdAt: 3, address: 'Mühlenstraße 3, 10243 Berlin' }),
    makePlace({ id: 'd', name: 'Reichstag', createdAt: 4, reachedAt: at('2026-12-06', '11:00'), photoIds: ['y', 'z'] }),
    makePlace({ id: 'e', name: 'Curry 36', category: 'eat', createdAt: 5 }),
  ],
});

function setup(tab: Category = 'visit', day: DayFilter = 'all', t = trip) {
  const props = {
    store: fakeStore(t), tab, onTab: vi.fn(), day, onDay: vi.fn(), onOpenPlace: vi.fn(), onToggle: vi.fn(), onPlan: vi.fn(),
    onAdd: vi.fn(), onRecap: vi.fn(), onItinerary: vi.fn(), onEditTrip: vi.fn(),
  };
  render(<Main {...props} />);
  return props;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-06T15:00:00'));
});
afterEach(() => vi.useRealTimers());

describe('Main', () => {
  it('shows the quest title and today', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'TripUs Berlin' })).toBeInTheDocument();
    expect(screen.getByText('Day 2 of 6')).toBeInTheDocument();
  });

  it('counts places per tab', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Visit (4)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Eat & Drink (1)' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('lists unreached in added order, then reached newest first', () => {
    setup();
    const names = screen.getAllByRole('button', { name: /^Mark as/ }).map(b => b.getAttribute('aria-label'));
    expect(names).toEqual([
      'Mark as reached: Brandenburger Tor',
      'Mark as reached: East Side Gallery',
      'Mark as not visited: Reichstag',
      'Mark as not visited: Museumsinsel',
    ]);
  });

  it('shows the address before and the day + photos after reaching', () => {
    setup();
    const rows = screen.getAllByRole('listitem');
    expect(within(rows[1]).getByText('Mühlenstraße 3, 10243 Berlin')).toBeInTheDocument();
    expect(within(rows[2]).getByText('Day 2 · 2 photos')).toBeInTheDocument();
    expect(within(rows[3]).getByText('Day 1 · 1 photo')).toBeInTheDocument();
  });

  it('ticks with the checkbox and opens with the row', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: 'Mark as reached: Brandenburger Tor' }));
    expect(props.onToggle).toHaveBeenCalledWith('a');
    await user.click(screen.getByRole('button', { name: /^Museumsinsel/ }));
    expect(props.onOpenPlace).toHaveBeenCalledWith('b');
  });

  it('switches tab, adds a place, opens recap and settings', async () => {
    const user = userEvent.setup();
    const props = setup();
    await user.click(screen.getByRole('button', { name: 'Eat & Drink (1)' }));
    expect(props.onTab).toHaveBeenCalledWith('eat');
    await user.click(screen.getByRole('button', { name: '+ Add place' }));
    expect(props.onAdd).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Open recap' }));
    expect(props.onRecap).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Open itinerary' }));
    expect(props.onItinerary).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Edit trip' }));
    expect(props.onEditTrip).toHaveBeenCalled();
  });

  it('shows the empty message on an empty tab', () => {
    const props = { store: fakeStore(makeTrip()), tab: 'eat' as const, onTab: vi.fn(), day: 'all' as const, onDay: vi.fn(), onOpenPlace: vi.fn(), onToggle: vi.fn(), onPlan: vi.fn(), onAdd: vi.fn(), onRecap: vi.fn(), onItinerary: vi.fn(), onEditTrip: vi.fn() };
    render(<Main {...props} />);
    expect(screen.getByText('Nothing here yet. Add your first place.')).toBeInTheDocument();
  });

  describe('days', () => {
    const planned = makeTrip({
      places: [
        makePlace({ id: 'p1', name: 'Tempelhof', createdAt: 1, plannedDay: 3 }),
        makePlace({ id: 'p2', name: 'Museumsinsel', createdAt: 2 }),
        makePlace({ id: 'p3', name: 'Reichstag', createdAt: 3, plannedDay: 4 }),
      ],
    });

    it('picks a day from the chips', async () => {
      const props = setup('visit', 'all', planned);
      expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
      await userEvent.click(screen.getByRole('button', { name: 'Day 3' }));
      expect(props.onDay).toHaveBeenCalledWith(3);
    });

    it('jumps to today from the header', async () => {
      const props = setup('visit', 4, planned);
      await userEvent.click(screen.getByRole('button', { name: 'Day 2 of 6' }));
      expect(props.onDay).toHaveBeenCalledWith(2);
    });

    it('shows the day, then any-day places, and hides other days', () => {
      setup('visit', 3, planned);
      expect(screen.getByRole('button', { name: 'Day 3' })).toHaveAttribute('aria-pressed', 'true');
      const names = screen.getAllByRole('button', { name: /^(Tempelhof|Museumsinsel|Reichstag)/ }).map(b => b.textContent);
      expect(names[0]).toMatch(/^Tempelhof/);
      expect(names[1]).toMatch(/^Museumsinsel/);
      expect(names).toHaveLength(2);
      expect(screen.getByText('Any day')).toBeInTheDocument();
    });

    it('says when a day has nothing planned', () => {
      setup('visit', 5, makeTrip({ places: [makePlace({ id: 'x', name: 'Tor', plannedDay: 1 })] }));
      expect(screen.getByText('Nothing planned for Day 5 yet.')).toBeInTheDocument();
    });

    it('shows the planned day in the All list', () => {
      setup('visit', 'all', planned);
      expect(screen.getByText('Day 3 · Pariser Platz, 10117 Berlin')).toBeInTheDocument();
    });

    it('drops the separator when there is no address', () => {
      setup('visit', 'all', makeTrip({ places: [makePlace({ id: 'x', name: 'Tor', address: '', plannedDay: 2 })] }));
      expect(screen.getByText('Day 2', { selector: 'span' })).toBeInTheDocument();
    });
  });

  it('suggests nearby places of the open tab for a chosen day', async () => {
    const props = setup('visit', 2);
    const nearby = screen.getByRole('group', { name: 'Nearby for Day 2' });
    expect(within(nearby).getByText('East Side Gallery')).toBeInTheDocument();
    expect(within(nearby).queryByText('Curry 36')).not.toBeInTheDocument();
    await userEvent.click(within(nearby).getByRole('button', { name: 'Add East Side Gallery to Day 2' }));
    expect(props.onPlan).toHaveBeenCalledWith('c', 2);
  });

  it('shows no nearby block when all days are shown', () => {
    setup('visit', 'all');
    expect(screen.queryByText('Nearby on your list')).not.toBeInTheDocument();
  });
});

