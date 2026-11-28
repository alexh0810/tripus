import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setTheme } from '../ui/theme';
import { importBackup } from '../backup/backup';
import { geocode } from '../geo/geocode';
import { fakeStore } from '../test/fakeStore';
import { makeTrip } from '../test/fixtures';
import { Setup } from './Setup';

vi.mock('../geo/geocode', () => ({ geocode: vi.fn() }));
vi.mock('../backup/backup', () => ({ importBackup: vi.fn() }));
vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));

beforeEach(() => {
  vi.mocked(geocode).mockReset().mockResolvedValue({ lat: 52.53, lng: 13.4 });
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

async function fillNewTrip() {
  await userEvent.type(screen.getByLabelText('Destination'), 'Berlin');
  fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2026-12-05' } });
  fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2026-12-10' } });
  await userEvent.type(screen.getByLabelText('Home base'), 'Torstraße 1, 10119 Berlin');
  await userEvent.type(screen.getByLabelText('Name'), 'Alex');
}

describe('Setup (new trip)', () => {
  it('geocodes Home and creates the trip', async () => {
    const store = fakeStore(null);
    const onDone = vi.fn();
    render(<Setup store={store} toast={vi.fn()} onDone={onDone} />);
    await fillNewTrip();
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(geocode).toHaveBeenCalledWith('Torstraße 1, 10119 Berlin', 'Berlin');
    expect(store.createTrip).toHaveBeenCalledWith({
      destination: 'Berlin',
      startDate: '2026-12-05',
      endDate: '2026-12-10',
      home: { address: 'Torstraße 1, 10119 Berlin', lat: 52.53, lng: 13.4 },
      players: [{ name: 'Alex' }],
    });
  });

  it('saves a picked profile photo after the trip exists', async () => {
    const store = fakeStore(null);
    render(<Setup store={store} toast={vi.fn()} onDone={vi.fn()} />);
    await fillNewTrip();
    const file = new File(['x'], 'alex.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByLabelText('Profile picture for Alex'), file);
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(store.setAvatar).toHaveBeenCalled());
    expect(store.setAvatar).toHaveBeenCalledWith('p1', file); // id from the Trip createTrip resolved to
  });

  it('matches each avatar to its player by position, skipping unnamed players', async () => {
    const store = fakeStore(null);
    render(<Setup store={store} toast={vi.fn()} onDone={vi.fn()} />);
    await fillNewTrip();
    await userEvent.click(screen.getByRole('button', { name: '+ Add player' }));
    await userEvent.click(screen.getByRole('button', { name: '+ Add player' }));
    await userEvent.type(screen.getAllByLabelText('Name')[2], 'Sam');
    const file = new File(['s'], 'sam.jpg', { type: 'image/jpeg' });
    await userEvent.upload(screen.getByLabelText('Profile picture for Sam'), file);
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(store.setAvatar).toHaveBeenCalled());
    expect(vi.mocked(store.createTrip).mock.calls[0][0].players).toEqual([{ name: 'Alex' }, { name: 'Sam' }]);
    expect(store.setAvatar).toHaveBeenCalledWith('p2', file);
  });

  it('needs a player name', async () => {
    const store = fakeStore(null);
    const toast = vi.fn();
    render(<Setup store={store} toast={toast} onDone={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Destination'), 'Berlin');
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2026-12-05' } });
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2026-12-10' } });
    await userEvent.type(screen.getByLabelText('Home base'), 'Torstraße 1');
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    expect(toast).toHaveBeenCalledWith('Add at least one player name.');
    expect(store.createTrip).not.toHaveBeenCalled();
  });

  it('rejects a last day before the first day', async () => {
    const toast = vi.fn();
    render(<Setup store={fakeStore(null)} toast={toast} onDone={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Destination'), 'Berlin');
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2026-12-05' } });
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    expect(toast).toHaveBeenCalledWith("The last day can't be before the first day.");
  });

  it('stops when Home cannot be found', async () => {
    vi.mocked(geocode).mockResolvedValue(null);
    const store = fakeStore(null);
    const toast = vi.fn();
    render(<Setup store={store} toast={toast} onDone={vi.fn()} />);
    await fillNewTrip();
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("Couldn't find your home base. Check the address and your signal."));
    expect(store.createTrip).not.toHaveBeenCalled();
  });
});

describe('Setup (trip settings)', () => {
  it('prefills the trip and saves without re-geocoding an unchanged Home', async () => {
    const trip = makeTrip();
    const store = fakeStore(trip);
    const onDone = vi.fn();
    render(<Setup store={store} toast={vi.fn()} onDone={onDone} onBack={vi.fn()} />);
    expect(screen.getByLabelText('Destination')).toHaveValue('Berlin');
    expect(screen.getAllByLabelText('Name').map(i => (i as HTMLInputElement).value)).toEqual(['Alex', 'Sam']);
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(geocode).not.toHaveBeenCalled();
    expect(store.updateTrip).toHaveBeenCalledWith(expect.objectContaining({ home: trip.home, players: trip.players }));
  });

  it('gives a player added later the next ring colour', async () => {
    const store = fakeStore(makeTrip());
    render(<Setup store={store} toast={vi.fn()} onDone={vi.fn()} onBack={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: '+ Add player' }));
    await userEvent.type(screen.getAllByLabelText('Name')[2], 'Kim');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(store.updateTrip).toHaveBeenCalled());
    const players = vi.mocked(store.updateTrip).mock.calls[0][0].players!;
    expect(players[2]).toEqual({ id: expect.any(String), name: 'Kim', color: '#FFCF99' });
  });
});

describe('Setup (theme)', () => {
  afterEach(() => setTheme('classic'));

  it('switches to Christmas right away and remembers it', async () => {
    render(<Setup store={fakeStore(makeTrip())} toast={vi.fn()} onDone={vi.fn()} onBack={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Classic' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Christmas' }));
    expect(screen.getByRole('button', { name: 'Christmas' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('christmas');
    expect(localStorage.getItem('tripus-theme')).toBe('christmas');
  });

  it('is not offered when starting a new trip', () => {
    render(<Setup store={fakeStore(null)} toast={vi.fn()} onDone={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Christmas' })).toBeNull();
  });
});

describe('Setup (restore from backup)', () => {
  const pick = (file: File) => fireEvent.change(screen.getByLabelText('Restore from backup'), { target: { files: [file] } });

  it('restores a backup on a fresh phone, then reloads', async () => {
    vi.mocked(importBackup).mockResolvedValueOnce(makeTrip());
    const onRestored = vi.fn();
    render(<Setup store={fakeStore(null)} toast={vi.fn()} onDone={vi.fn()} onRestored={onRestored} />);
    const file = new File(['{}'], 'tripus-berlin.json', { type: 'application/json' });
    pick(file);
    await waitFor(() => expect(onRestored).toHaveBeenCalled());
    expect(importBackup).toHaveBeenCalledWith(file);
  });

  it('shows the error for a file that is not a backup', async () => {
    vi.mocked(importBackup).mockRejectedValueOnce(new Error('Not a TripUs backup'));
    const toast = vi.fn();
    const onRestored = vi.fn();
    render(<Setup store={fakeStore(null)} toast={toast} onDone={vi.fn()} onRestored={onRestored} />);
    pick(new File(['nope'], 'notes.json'));
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Not a TripUs backup'));
    expect(onRestored).not.toHaveBeenCalled();
  });

  it('is not offered in trip settings', () => {
    render(<Setup store={fakeStore(makeTrip())} toast={vi.fn()} onDone={vi.fn()} onBack={vi.fn()} />);
    expect(screen.queryByLabelText('Restore from backup')).toBeNull();
  });
});
