import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Avatar, initialOf } from './Avatar';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));

describe('Avatar', () => {
  it('shows the initial when there is no photo', () => {
    render(<Avatar player={{ id: 'p1', name: 'alex', color: '#FF8C42' }} />);
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('shows the stored photo', () => {
    const { container } = render(<Avatar player={{ id: 'p1', name: 'Alex', color: '#FF8C42', avatarPhotoId: 'ph1' }} />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:ph1');
  });

  it('prefers src over the stored photo', () => {
    const { container } = render(<Avatar src="blob:preview" player={{ id: 'p1', name: 'Alex', color: '#FF8C42', avatarPhotoId: 'ph1' }} />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'blob:preview');
  });

  it('initialOf falls back to ?', () => {
    expect(initialOf('  ')).toBe('?');
  });
});
