import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mapsUrl } from '../model/rules';
import { fakeStore } from '../test/fakeStore';
import { at, makePlace, makeTrip } from '../test/fixtures';
import { PlaceCard } from './PlaceCard';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));

const open = makePlace({ id: 'a', name: 'Curry 36', category: 'eat', note: 'Bring some cash.', address: 'Mehringdamm 36, 10961 Berlin' });
const done = makePlace({ id: 'b', name: 'Museumsinsel', reachedAt: at('2026-12-06', '11:00'), photoIds: ['p1', 'p2'], memory: 'Rain' });

function setup(placeId: string, over = {}) {
  const store = fakeStore(makeTrip({ places: [open, done] }), over);
  const props = { store, placeId, onBack: vi.fn(), onEdit: vi.fn(), onToggle: vi.fn(), toast: vi.fn() };
  render(<PlaceCard {...props} />);
  return props;
}

afterEach(() => vi.restoreAllMocks());

describe('PlaceCard', () => {
  it('shows name, note, address and a Google Maps link', () => {
    setup('a');
    expect(screen.getByRole('heading', { name: 'Curry 36' })).toBeInTheDocument();
    expect(screen.getByText('Place to eat & drink')).toBeInTheDocument();
    expect(screen.getByText('Bring some cash.')).toBeInTheDocument();
    expect(screen.getByText('Mehringdamm 36, 10961 Berlin')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Open in Google Maps' });
    expect(link).toHaveAttribute('href', mapsUrl(open));
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('ticks an unreached place', async () => {
    const props = setup('a');
    expect(screen.getByText('Once you get here, you can write a short memory note.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Memory note')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: "We're here!" }));
    expect(props.onToggle).toHaveBeenCalledWith('a');
  });

  it('shows the reached day and unticks', async () => {
    const props = setup('b');
    expect(screen.getByText('Reached on Day 2')).toBeInTheDocument();
    expect(screen.getByText('Sun 6 Dec')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mark as not visited' }));
    expect(props.onToggle).toHaveBeenCalledWith('b');
  });

  it('shows photos and counts them', () => {
    setup('b');
    expect(screen.getAllByAltText('Photo at Museumsinsel')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: /Memories · 2/ })).toBeInTheDocument();
  });

  it('saves the memory note with a 200-character counter', async () => {
    const props = setup('b');
    const box = screen.getByLabelText('Memory note');
    expect(box).toHaveAttribute('maxLength', '200');
    expect(screen.getByText('4/200')).toBeInTheDocument();
    await userEvent.type(box, 'y walk');
    expect(screen.getByText('10/200')).toBeInTheDocument();
    expect(props.store.setMemory).toHaveBeenLastCalledWith('b', 'Rainy walk');
  });

  it('adds photos from the picker', async () => {
    const props = setup('a');
    const files = [new File(['1'], '1.jpg', { type: 'image/jpeg' }), new File(['2'], '2.jpg', { type: 'image/jpeg' })];
    await userEvent.upload(screen.getByLabelText('Add photos'), files);
    expect(props.store.addPhotos).toHaveBeenCalledWith('a', files);
  });

  it('shows an error when a photo fails to save', async () => {
    const props = setup('a', { addPhotos: vi.fn().mockRejectedValue(new Error('quota')) });
    await userEvent.upload(screen.getByLabelText('Add photos'), new File(['1'], '1.jpg', { type: 'image/jpeg' }));
    await waitFor(() => expect(props.toast).toHaveBeenCalledWith("Couldn't save that photo. Try again."));
  });

  it('warns before adding photos when storage is nearly full', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const props = setup('a', { storageWarning: true });
    await userEvent.upload(screen.getByLabelText('Add photos'), new File(['1'], '1.jpg', { type: 'image/jpeg' }));
    expect(window.confirm).toHaveBeenCalled();
    expect(props.store.addPhotos).not.toHaveBeenCalled();
  });

  it('removes the place after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const props = setup('a');
    await userEvent.click(screen.getByRole('button', { name: 'Remove place' }));
    await waitFor(() => expect(props.onBack).toHaveBeenCalled());
    expect(props.store.deletePlace).toHaveBeenCalledWith('a');
  });

  it('plans an unreached place for a day', async () => {
    const props = setup('a');
    await userEvent.selectOptions(screen.getByLabelText('Planned for'), 'Day 4 · Tue 8 Dec');
    expect(props.store.updatePlace).toHaveBeenCalledWith('a', { plannedDay: 4 });
    await userEvent.selectOptions(screen.getByLabelText('Planned for'), 'Any day');
    expect(props.store.updatePlace).toHaveBeenLastCalledWith('a', { plannedDay: undefined });
  });

  it('hides the plan once reached', () => {
    setup('b');
    expect(screen.queryByLabelText('Planned for')).toBeNull();
  });

  it('opens the edit form', async () => {
    const props = setup('a');
    await userEvent.click(screen.getByRole('button', { name: 'Edit place' }));
    expect(props.onEdit).toHaveBeenCalledWith('a');
  });

  it('deletes a photo after confirming', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    const props = setup('b');
    await userEvent.click(screen.getByRole('button', { name: 'Delete photo 1' }));
    expect(props.store.deletePhoto).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete photo 2' }));
    expect(confirm).toHaveBeenLastCalledWith('Delete this photo?');
    expect(props.store.deletePhoto).toHaveBeenCalledWith('b', 'p2');
  });
});
