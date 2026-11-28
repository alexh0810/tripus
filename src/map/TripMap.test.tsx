import { act, fireEvent, render, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tokenPosition, trailPoints } from '../model/rules';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { FakeMap, FakeMarker, resetMapMocks } from '../test/maplibreMock';
import { TripMap } from './TripMap';
import { sheetHeight } from '../ui/Sheet';
import { CHRISTMAS, setTheme } from '../ui/theme';

vi.mock('maplibre-gl', async () => (await import('../test/maplibreMock')).default);
vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));

const places = [
  makePlace({ id: 'a', name: 'Brandenburger Tor', lat: 52.5163, lng: 13.3777, reachedAt: at('2026-12-05', '10:00') }),
  makePlace({ id: 'b', name: 'Curry 36', category: 'eat', lat: 52.4935, lng: 13.3878 }),
];

beforeEach(resetMapMocks);

describe('TripMap', () => {
  it('adds Home, the token and one pin per place', () => {
    const trip = makeTrip({ places });
    render(<TripMap trip={trip} />);
    expect(FakeMarker.instances).toHaveLength(2 + places.length);
    const token = FakeMarker.instances.find(m => within(m.getElement()).queryByRole('img', { name: 'Group: Alex, Sam' }))!;
    const pos = tokenPosition(trip);
    expect(token.lngLat).toEqual([pos.lng, pos.lat]);
  });

  it('draws the trail through reached places once the map loads', () => {
    const trip = makeTrip({ places });
    render(<TripMap trip={trip} />);
    act(() => FakeMap.instances[0].fire('load'));
    const data = FakeMap.instances[0].sources.trail.data as { geometry: { coordinates: number[][] } };
    expect(data.geometry.coordinates).toEqual(trailPoints(trip).map(p => [p.lng, p.lat]));
  });

  it('opens a place when its pin is tapped', () => {
    const onOpenPlace = vi.fn();
    render(<TripMap trip={makeTrip({ places })} onOpenPlace={onOpenPlace} />);
    const pin = FakeMarker.instances.find(m => within(m.getElement()).queryByRole('button', { name: 'Curry 36' }))!;
    fireEvent.click(within(pin.getElement()).getByRole('button', { name: 'Curry 36' }));
    expect(onOpenPlace).toHaveBeenCalledWith('b');
  });

  it('pans to the token when a new place is reached', () => {
    const trip = makeTrip({ places });
    const { rerender } = render(<TripMap trip={trip} />);
    const reached = { ...places[1], reachedAt: at('2026-12-05', '13:00') };
    rerender(<TripMap trip={{ ...trip, places: [places[0], reached] }} />);
    expect(FakeMap.instances[0].easeTo).toHaveBeenCalledWith(expect.objectContaining({ center: [reached.lng, reached.lat] }));
  });

  it('frames Home and every stop above the half-open sheet on load', () => {
    render(<TripMap trip={makeTrip({ places })} />);
    act(() => FakeMap.instances[0].fire('load'));
    const [bounds, opts] = FakeMap.instances[0].fitBounds.mock.calls[0];
    expect(bounds).toEqual([[13.3777, 52.4935], [expect.any(Number), expect.any(Number)]]);
    expect(opts.padding.bottom).toBeGreaterThan(sheetHeight('half', window.innerHeight));
  });

  it('refits to show a newly added place', () => {
    const trip = makeTrip({ places });
    const { rerender } = render(<TripMap trip={trip} />);
    act(() => FakeMap.instances[0].fire('load'));
    const far = makePlace({ id: 'c', name: 'Tempelhofer Feld', lat: 52.4731, lng: 13.4039 });
    rerender(<TripMap trip={{ ...trip, places: [...places, far] }} />);
    const [bounds] = FakeMap.instances[0].fitBounds.mock.calls.at(-1)!;
    expect(bounds[0][1]).toBe(52.4731);
  });

  it('removes the pin of a deleted place', () => {
    const trip = makeTrip({ places });
    const { rerender } = render(<TripMap trip={trip} />);
    rerender(<TripMap trip={{ ...trip, places: [places[0]] }} />);
    expect(FakeMarker.instances.filter(m => m.removed)).toHaveLength(1);
  });

  it('fits the chosen day and shows only its pins', () => {
    const trip = makeTrip({ places: [
      makePlace({ id: 'a', name: 'Tor', lat: 52.5163, lng: 13.3777, plannedDay: 2 }),
      makePlace({ id: 'b', name: 'Gallery', lat: 52.505, lng: 13.44, plannedDay: 3 }),
      makePlace({ id: 'c', name: 'Park', lat: 52.48, lng: 13.40 }),
    ] });
    const { rerender } = render(<TripMap trip={trip} focusDay="all" />);
    const m = FakeMap.instances[0];
    act(() => m.fire('load'));
    rerender(<TripMap trip={trip} focusDay={2} />);
    const [bounds] = m.fitBounds.mock.calls.at(-1)!;
    expect(bounds).toEqual([[13.3777, 52.5163], [13.4013, 52.5291]]); // Home + Day 2 only
    const pin = (name: string) => FakeMarker.instances.map(x => x.getElement()).find(el => within(el).queryByRole('button', { name }))!;
    expect(pin('Gallery')).toBeUndefined();
    expect(pin('Tor')).toBeDefined();
    expect(pin('Park')).toBeUndefined(); // any-day places stay in the list, not on a day's map
    rerender(<TripMap trip={trip} focusDay="all" />);
    expect(pin('Gallery')).toBeDefined();
    expect(pin('Park')).toBeDefined();
  });

  it('restyles for a new theme and redraws the trail on top', () => {
    const trip = makeTrip({ places });
    render(<TripMap trip={trip} />);
    const m = FakeMap.instances[0];
    act(() => m.fire('load'));
    act(() => setTheme('christmas'));
    const [style] = m.setStyle.mock.calls[0];
    expect(style.layers[0].paint['background-color']).toBe(CHRISTMAS.cream);
    m.sources = {};
    m.layers = [];
    act(() => m.fire('style.load'));
    expect(m.sources.trail).toBeDefined();
    expect(m.layers).toEqual([expect.objectContaining({ id: 'trail', paint: expect.objectContaining({ 'line-color': CHRISTMAS.crimson }) })]);
    act(() => setTheme('classic'));
  });

  it('puts every pin on the live map when React mounts it twice', () => {
    render(<StrictMode><TripMap trip={makeTrip({ places })} /></StrictMode>);
    const live = FakeMap.instances.at(-1);
    const onLive = FakeMarker.instances.filter(m => m.map === live && within(m.getElement()).queryByRole('button'));
    expect(onLive.map(m => m.getElement().querySelector('button')!.getAttribute('aria-label')).sort()).toEqual(['Brandenburger Tor', 'Curry 36']);
  });
});
