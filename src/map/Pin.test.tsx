import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setTheme } from '../ui/theme';
import { makePlace } from '../test/fixtures';
import { Pin } from './Pin';

afterEach(() => setTheme('classic'));

describe('Pin', () => {
  it('is grey until reached', () => {
    render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel' })} />);
    const pin = screen.getByRole('button', { name: 'Museumsinsel' });
    expect(pin).toHaveAttribute('data-reached', 'false');
    expect(pin).toHaveStyle({ borderColor: '#E2D8CC' });
  });

  it('turns Blue for a reached Visit place and Eat-crimson for a reached Eat place', () => {
    const { rerender } = render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel', reachedAt: 5 })} />);
    expect(screen.getByRole('button', { name: 'Museumsinsel' })).toHaveStyle({ borderColor: '#111D4A' });
    rerender(<Pin place={makePlace({ id: 'b', name: 'Curry 36', category: 'eat', reachedAt: 5 })} />);
    expect(screen.getByRole('button', { name: 'Curry 36' })).toHaveStyle({ borderColor: '#92140C' });
  });

  it('turns pine green for a reached Visit place under Christmas', () => {
    render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel', reachedAt: 5 })} />);
    act(() => setTheme('christmas'));
    expect(screen.getByRole('button', { name: 'Museumsinsel' })).toHaveStyle({ borderColor: '#1F5A3D' });
  });

  it('shows the place name under the pin', () => {
    render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel' })} />);
    expect(screen.getByRole('button', { name: 'Museumsinsel' })).toHaveTextContent('Museumsinsel');
  });

  it('opens the place on tap', async () => {
    const onOpen = vi.fn();
    render(<Pin place={makePlace({ id: 'a', name: 'Museumsinsel' })} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole('button', { name: 'Museumsinsel' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
