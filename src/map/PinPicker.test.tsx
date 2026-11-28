import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeMap, FakeMarker, resetMapMocks } from '../test/maplibreMock';
import { PinPicker } from './PinPicker';

vi.mock('maplibre-gl', async () => (await import('../test/maplibreMock')).default);

beforeEach(resetMapMocks);

describe('PinPicker', () => {
  it('starts at the value with a draggable pin', () => {
    render(<PinPicker value={{ lat: 52.5, lng: 13.4 }} onChange={() => {}} />);
    expect(FakeMarker.instances[0].options.draggable).toBe(true);
    expect(FakeMarker.instances[0].lngLat).toEqual([13.4, 52.5]);
  });

  it('reports the new spot after a drag', () => {
    const onChange = vi.fn();
    render(<PinPicker value={{ lat: 52.5, lng: 13.4 }} onChange={onChange} />);
    const marker = FakeMarker.instances[0];
    marker.setLngLat([13.41, 52.51]);
    act(() => marker.fire('dragend'));
    expect(onChange).toHaveBeenCalledWith({ lat: 52.51, lng: 13.41 });
  });

  it('moves the pin to a tapped spot', () => {
    const onChange = vi.fn();
    render(<PinPicker value={{ lat: 52.5, lng: 13.4 }} onChange={onChange} />);
    act(() => FakeMap.instances[0].fire('click', { lngLat: { lat: 52.52, lng: 13.42 } }));
    expect(FakeMarker.instances[0].lngLat).toEqual([13.42, 52.52]);
    expect(onChange).toHaveBeenCalledWith({ lat: 52.52, lng: 13.42 });
  });
});
