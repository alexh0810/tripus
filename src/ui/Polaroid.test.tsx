import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Polaroid } from './Polaroid';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: (id?: string) => (id ? `blob:${id}` : undefined) }));

describe('Polaroid', () => {
  it('shows the photo with its alt text', () => {
    render(<Polaroid photoId="ph1" alt="Photo at Curry 36" index={0} />);
    expect(screen.getByAltText('Photo at Curry 36')).toHaveAttribute('src', 'blob:ph1');
  });
});
