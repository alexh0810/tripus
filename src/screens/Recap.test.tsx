import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportBackup, importBackup } from '../backup/backup';
import { shareRecap } from '../recap/buildRecap';
import { fakeStore } from '../test/fakeStore';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { Recap } from './Recap';

vi.mock('../map/TripMap', () => ({ TripMap: () => null }));
vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));
vi.mock('../recap/buildRecap', () => ({ shareRecap: vi.fn(async () => {}) }));
vi.mock('../backup/backup', () => ({ exportBackup: vi.fn(async () => {}), importBackup: vi.fn(async () => ({})) }));

const trip = makeTrip({
  places: [
    makePlace({ id: 'a', name: 'Brandenburger Tor', reachedAt: at('2026-12-05', '10:00'), memory: 'Sunset was unreal', photoIds: ['p1'] }),
    makePlace({ id: 'b', name: 'Curry 36', category: 'eat', reachedAt: at('2026-12-06', '13:00') }),
    makePlace({ id: 'c', name: 'Museumsinsel' }),
  ],
});

function setup(t = trip) {
  const props = { store: fakeStore(t), onBack: vi.fn(), toast: vi.fn(), onImported: vi.fn() };
  render(<Recap {...props} />);
  return props;
}

afterEach(() => vi.clearAllMocks());

describe('Recap', () => {
  it('shows the trip summary, players and days', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'TripUs Berlin' })).toBeInTheDocument();
    expect(screen.getByText('5 Dec – 10 Dec · 6 days · 2 stops')).toBeInTheDocument();
    expect(screen.getByText('Alex')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Day 1 · Sat 5 Dec/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Day 2 · Sun 6 Dec/ })).toBeInTheDocument();
    expect(screen.getByText('“Sunset was unreal”')).toBeInTheDocument();
    expect(screen.getByAltText('Photo at Brandenburger Tor')).toHaveAttribute('src', 'blob:p1');
    expect(screen.queryByText('Museumsinsel')).toBeNull();
  });

  it('uses singular words for one stop', () => {
    setup(makeTrip({ endDate: '2026-12-05', places: [makePlace({ id: 'a', name: 'Brandenburger Tor', reachedAt: at('2026-12-05', '10:00') })] }));
    expect(screen.getByText('5 Dec – 5 Dec · 1 day · 1 stop')).toBeInTheDocument();
  });

  it('says so when nothing is reached yet', () => {
    setup(makeTrip());
    expect(screen.getByText('No stops yet. Tick a place on the map to start your trail.')).toBeInTheDocument();
  });

  it('shares the recap and exports a backup', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Share recap' }));
    expect(shareRecap).toHaveBeenCalledWith(trip);
    await userEvent.click(screen.getByRole('button', { name: 'Export backup' }));
    expect(exportBackup).toHaveBeenCalledWith(trip);
  });

  it('says so when the recap cannot be built', async () => {
    vi.mocked(shareRecap).mockRejectedValueOnce(new Error('quota'));
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Share recap' }));
    await waitFor(() => expect(props.toast).toHaveBeenCalledWith("Couldn't create the recap. Try again."));
  });

  it('imports a backup after confirmation, then reloads', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const props = setup();
    const file = new File(['{}'], 'backup.json', { type: 'application/json' });
    await userEvent.upload(screen.getByLabelText('Import backup'), file);
    await waitFor(() => expect(props.onImported).toHaveBeenCalled());
    expect(importBackup).toHaveBeenCalledWith(file);
  });

  it('keeps the trip when the import is cancelled or invalid', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const props = setup();
    const file = new File(['x'], 'bad.json');
    await userEvent.upload(screen.getByLabelText('Import backup'), file);
    expect(importBackup).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    vi.mocked(importBackup).mockRejectedValueOnce(new Error('Not a TripUs backup'));
    await userEvent.upload(screen.getByLabelText('Import backup'), file);
    await waitFor(() => expect(props.toast).toHaveBeenCalledWith('Not a TripUs backup'));
    expect(props.onImported).not.toHaveBeenCalled();
  });
});
