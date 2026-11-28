import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GroupToken } from './GroupToken';

vi.mock('../store/usePhotoUrl', () => ({ usePhotoUrl: () => undefined }));

describe('GroupToken', () => {
  it('shows every player face in one token', () => {
    render(<GroupToken players={[{ id: 'p1', name: 'Alex', color: '#92140C' }, { id: 'p2', name: 'Sam', color: '#111D4A' }]} />);
    const token = screen.getByRole('img', { name: 'Group: Alex, Sam' });
    expect(token).toHaveTextContent('AS');
  });
});
