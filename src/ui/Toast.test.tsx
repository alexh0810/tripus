import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Toast } from './Toast';

afterEach(() => vi.useRealTimers());

describe('Toast', () => {
  it('shows the message and clears it after 2.6 s', () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<Toast message="Curry 36 is on the map." onDone={onDone} />);
    expect(screen.getByRole('status')).toHaveTextContent('Curry 36 is on the map.');
    act(() => vi.advanceTimersByTime(2599));
    expect(onDone).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('renders nothing for an empty message', () => {
    render(<Toast message="" onDone={() => {}} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
