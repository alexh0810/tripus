import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category } from '../model/types';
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

function setup(tab: Category = 'visit') {
  const props = {
    store: fakeStore(trip), tab, onTab: vi.fn(), onOpenPlace: vi.fn(), onToggle: vi.fn(),
    onAdd: vi.fn(), onRecap: vi.fn(), onEditTrip: vi.fn(),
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
    await user.click(screen.getByRole('button', { name: 'Edit trip' }));
    expect(props.onEditTrip).toHaveBeenCalled();
  });

  it('shows the empty message on an empty tab', () => {
    const props = { store: fakeStore(makeTrip()), tab: 'eat' as const, onTab: vi.fn(), onOpenPlace: vi.fn(), onToggle: vi.fn(), onAdd: vi.fn(), onRecap: vi.fn(), onEditTrip: vi.fn() };
    render(<Main {...props} />);
    expect(screen.getByText('Nothing here yet. Add your first place.')).toBeInTheDocument();
  });
});
