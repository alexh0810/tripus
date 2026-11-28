import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useTrip } from './store/useTrip';
import { fakeStore } from './test/fakeStore';
import { at, makePlace, makeTrip } from './test/fixtures';

vi.mock('./store/useTrip', () => ({ useTrip: vi.fn() }));
vi.mock('./store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));
vi.mock('./map/TripMap', () => ({ TripMap: () => null }));
vi.mock('./map/PinPicker', () => ({ PinPicker: () => null }));

const trip = makeTrip({
  places: [
    makePlace({ id: 'a', name: 'Brandenburger Tor' }),
    makePlace({ id: 'b', name: 'Museumsinsel', reachedAt: at('2026-12-05', '10:00') }),
  ],
});

afterEach(() => vi.useRealTimers());

describe('App', () => {
  it('shows a splash until storage is ready', () => {
    vi.mocked(useTrip).mockReturnValue({ ...fakeStore(null), ready: false });
    render(<App />);
    expect(screen.getByText('TripUs')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start the quest' })).toBeNull();
  });

  it('starts on Setup when there is no trip', () => {
    vi.mocked(useTrip).mockReturnValue(fakeStore(null));
    render(<App />);
    expect(screen.getByRole('button', { name: 'Start the quest' })).toBeInTheDocument();
  });

  it('ticks a place, then opens its card after the token moves', async () => {
    vi.useFakeTimers();
    const store = fakeStore(trip);
    vi.mocked(useTrip).mockReturnValue(store);
    render(<App />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Mark as reached: Brandenburger Tor' })); });
    expect(store.toggleReached).toHaveBeenCalledWith('a');
    expect(screen.queryByRole('heading', { name: 'Brandenburger Tor' })).toBeNull();
    act(() => vi.advanceTimersByTime(1100));
    expect(screen.getByRole('heading', { name: 'Brandenburger Tor' })).toBeInTheDocument();
  });

  it('unticks with a toast and stays on the map', async () => {
    const store = fakeStore(trip);
    vi.mocked(useTrip).mockReturnValue(store);
    render(<App />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Mark as not visited: Museumsinsel' })); });
    expect(store.toggleReached).toHaveBeenCalledWith('b');
    expect(screen.getByRole('status')).toHaveTextContent('Museumsinsel unticked. The group steps back.');
  });

  it('opens a place card and returns to the map', () => {
    vi.mocked(useTrip).mockReturnValue(fakeStore(trip));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Brandenburger Tor/ }));
    expect(screen.getByRole('heading', { name: 'Brandenburger Tor' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    expect(screen.getByRole('heading', { name: 'TripUs Berlin' })).toBeInTheDocument();
  });

  it('opens trip settings and the recap', () => {
    vi.mocked(useTrip).mockReturnValue(fakeStore(trip));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit trip' }));
    expect(screen.getByRole('heading', { name: 'Trip settings' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open recap' }));
    expect(screen.getByRole('button', { name: 'Share recap' })).toBeInTheDocument();
  });

  it('opens the itinerary, and places and Add place return to it', () => {
    vi.mocked(useTrip).mockReturnValue(fakeStore(trip));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open itinerary' }));
    expect(screen.getByRole('heading', { name: 'Itinerary' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Brandenburger Tor/ }));
    expect(screen.getByRole('heading', { name: 'Brandenburger Tor' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    expect(screen.getByRole('heading', { name: 'Itinerary' })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: '+ Add place' })[1]);
    expect(screen.getByLabelText('Day')).toHaveDisplayValue('Day 3 · Mon 7 Dec');
    fireEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    expect(screen.getByRole('heading', { name: 'Itinerary' })).toBeInTheDocument();
  });

  it('edits a place from its card and returns to it', async () => {
    const store = fakeStore(trip);
    vi.mocked(useTrip).mockReturnValue(store);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Brandenburger Tor/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit place' }));
    expect(screen.getByRole('heading', { name: 'Edit place' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to place' }));
    expect(screen.getByRole('heading', { name: 'Brandenburger Tor' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit place' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('heading', { name: 'Brandenburger Tor' })).toBeInTheDocument();
    expect(store.updatePlace).toHaveBeenCalledWith('a', expect.objectContaining({ name: 'Brandenburger Tor' }));
    expect(screen.getByText('Changes saved.')).toBeInTheDocument();
  });
});
