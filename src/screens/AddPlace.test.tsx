import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { geocode } from '../geo/geocode';
import { searchPlaces } from '../geo/searchPlaces';
import { fakeStore } from '../test/fakeStore';
import { makePlace, makeTrip } from '../test/fixtures';
import { AddPlace } from './AddPlace';

vi.mock('../geo/geocode', () => ({ geocode: vi.fn() }));
vi.mock('../geo/searchPlaces', () => ({ searchPlaces: vi.fn() }));
vi.mock('../map/PinPicker', async () => {
  const { createElement } = await import('react');
  return {
    PinPicker: ({ value, onChange }: { value: { lat: number; lng: number }; onChange: (p: { lat: number; lng: number }) => void }) =>
      createElement('button', { type: 'button', onClick: () => onChange({ lat: 52.49, lng: 13.38 }) }, `pin ${value.lat},${value.lng}`),
  };
});

beforeEach(() => {
  vi.mocked(geocode).mockReset();
  vi.mocked(searchPlaces).mockReset().mockResolvedValue([]);
});

function setup(defaultDay?: number) {
  const store = fakeStore(makeTrip());
  const props = { store, defaultCategory: 'visit' as const, defaultDay, onDone: vi.fn(), onBack: vi.fn(), toast: vi.fn() };
  render(<AddPlace {...props} />);
  return props;
}

describe('AddPlace', () => {
  it('needs a name', async () => {
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(props.toast).toHaveBeenCalledWith('Give the place a name first.');
    expect(geocode).not.toHaveBeenCalled();
  });

  it('looks up the address near the destination, lets you drag, then saves', async () => {
    vi.mocked(geocode).mockResolvedValue({ lat: 52.4935, lng: 13.3878 });
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Place to eat & drink' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Curry 36');
    await userEvent.type(screen.getByLabelText('Note'), 'Bring cash');
    await userEvent.type(screen.getByLabelText('Address'), 'Mehringdamm 36');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(geocode).toHaveBeenCalledWith('Mehringdamm 36', 'Berlin');
    expect(await screen.findByText('pin 52.4935,13.3878')).toBeInTheDocument();
    await userEvent.click(screen.getByText('pin 52.4935,13.3878'));
    await userEvent.click(screen.getByRole('button', { name: 'Save place' }));
    await waitFor(() => expect(props.onDone).toHaveBeenCalled());
    expect(props.store.addPlace).toHaveBeenCalledWith({
      category: 'eat', name: 'Curry 36', note: 'Bring cash', address: 'Mehringdamm 36', lat: 52.49, lng: 13.38,
    });
  });

  it('looks up the name when the address is empty', async () => {
    vi.mocked(geocode).mockResolvedValue({ lat: 52.5, lng: 13.4 });
    setup();
    await userEvent.type(screen.getByLabelText('Name'), 'Museumsinsel');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(geocode).toHaveBeenCalledWith('Museumsinsel', 'Berlin');
  });

  it('drops the pin on Home when the address is not found', async () => {
    vi.mocked(geocode).mockResolvedValue(null);
    setup();
    await userEvent.type(screen.getByLabelText('Name'), 'Hidden bar');
    await userEvent.type(screen.getByLabelText('Address'), 'Nowhere 1');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    expect(await screen.findByText("Couldn't find that address — drag the pin to the right spot.")).toBeInTheDocument();
    expect(screen.getByText('pin 52.5291,13.4013')).toBeInTheDocument();
  });

  it('goes back to the form to change details', async () => {
    vi.mocked(geocode).mockResolvedValue({ lat: 52.5, lng: 13.4 });
    setup();
    await userEvent.type(screen.getByLabelText('Name'), 'Museumsinsel');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Change details' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Museumsinsel');
  });

  it('saves the planned day, starting from the chosen day', async () => {
    vi.mocked(geocode).mockResolvedValue({ lat: 52.5, lng: 13.4 });
    const props = setup(2);
    const day = screen.getByLabelText('Day');
    expect(day).toHaveDisplayValue('Day 2 · Sun 6 Dec');
    await userEvent.selectOptions(day, 'Day 3 · Mon 7 Dec');
    await userEvent.type(screen.getByLabelText('Name'), 'Museumsinsel');
    await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Save place' }));
    await waitFor(() => expect(props.store.addPlace).toHaveBeenCalledWith(expect.objectContaining({ plannedDay: 3 })));
  });

  it('defaults to any day', () => {
    setup();
    expect(screen.getByLabelText('Day')).toHaveDisplayValue('Any day');
  });

  describe('suggestions', () => {
    const curry = { name: 'Curry 36', address: 'Mehringdamm 36, 10961 Berlin', area: 'Kreuzberg', lat: 52.4935, lng: 13.3877 };

    it('suggests places near Home as you type the name, and a pick skips the lookup', async () => {
      vi.mocked(searchPlaces).mockResolvedValue([curry]);
      const props = setup();
      await userEvent.type(screen.getByLabelText('Name'), 'Curr');
      const pick = await screen.findByRole('button', { name: /Curry 36.*Mehringdamm 36/ });
      expect(searchPlaces).toHaveBeenLastCalledWith('Curr', { lat: 52.5291, lng: 13.4013 }, expect.any(AbortSignal));
      await userEvent.click(pick);
      expect(screen.getByLabelText('Name')).toHaveValue('Curry 36');
      expect(screen.getByLabelText('Address')).toHaveValue('Mehringdamm 36, 10961 Berlin');
      expect(screen.queryByRole('list', { name: 'Suggestions' })).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
      expect(geocode).not.toHaveBeenCalled();
      await userEvent.click(await screen.findByRole('button', { name: 'Save place' }));
      await waitFor(() => expect(props.store.addPlace).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Curry 36', address: 'Mehringdamm 36, 10961 Berlin', lat: 52.4935, lng: 13.3877,
      })));
    });

    it('waits for 3 letters before searching', async () => {
      setup();
      await userEvent.type(screen.getByLabelText('Name'), 'Cu');
      await new Promise(r => setTimeout(r, 400));
      expect(searchPlaces).not.toHaveBeenCalled();
    });

    it('looks the address up again once you edit it after a pick', async () => {
      vi.mocked(searchPlaces).mockResolvedValue([curry]);
      vi.mocked(geocode).mockResolvedValue({ lat: 52.5, lng: 13.4 });
      setup();
      await userEvent.type(screen.getByLabelText('Name'), 'Curr');
      await userEvent.click(await screen.findByRole('button', { name: /Curry 36/ }));
      await userEvent.type(screen.getByLabelText('Address'), ' x');
      await userEvent.click(screen.getByRole('button', { name: 'Add to map' }));
      expect(geocode).toHaveBeenCalledWith('Mehringdamm 36, 10961 Berlin x', 'Berlin');
    });
  });

  describe('editing', () => {
    const curry = makePlace({ id: 'c', name: 'Curry 36', category: 'eat', note: 'Bring cash', address: 'Mehringdamm 36', lat: 52.4935, lng: 13.3877, plannedDay: 2 });
    function edit() {
      const store = fakeStore(makeTrip({ places: [curry] }));
      const props = { store, defaultCategory: 'visit' as const, place: curry, onDone: vi.fn(), onBack: vi.fn(), toast: vi.fn() };
      render(<AddPlace {...props} />);
      return props;
    }

    it('starts filled in and saves changes without a new lookup', async () => {
      const props = edit();
      expect(screen.getByRole('heading', { name: 'Edit place' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Place to eat & drink' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByLabelText('Note')).toHaveValue('Bring cash');
      expect(screen.getByLabelText('Day')).toHaveDisplayValue('Day 2 · Sun 6 Dec');
      await new Promise(r => setTimeout(r, 400));
      expect(searchPlaces).not.toHaveBeenCalled();
      await userEvent.clear(screen.getByLabelText('Note'));
      await userEvent.type(screen.getByLabelText('Note'), 'Cash only');
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(geocode).not.toHaveBeenCalled();
      expect(screen.getByText('pin 52.4935,13.3877')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
      await waitFor(() => expect(props.onDone).toHaveBeenCalled());
      expect(props.store.updatePlace).toHaveBeenCalledWith('c', {
        category: 'eat', name: 'Curry 36', note: 'Cash only', address: 'Mehringdamm 36', lat: 52.4935, lng: 13.3877, plannedDay: 2,
      });
      expect(props.store.addPlace).not.toHaveBeenCalled();
    });

    it('looks up a changed address', async () => {
      vi.mocked(geocode).mockResolvedValue({ lat: 52.5, lng: 13.4 });
      edit();
      await userEvent.clear(screen.getByLabelText('Address'));
      await userEvent.type(screen.getByLabelText('Address'), 'Kurfürstendamm 195');
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(geocode).toHaveBeenCalledWith('Kurfürstendamm 195', 'Berlin');
    });
  });
});
