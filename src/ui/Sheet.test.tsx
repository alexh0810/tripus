import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Sheet } from './Sheet';

describe('Sheet', () => {
  it('starts half open and cycles on handle tap', () => {
    const { container } = render(<Sheet header={<p>Tabs</p>}><p>List</p></Sheet>);
    const sheet = container.querySelector('section')!;
    const handle = screen.getByRole('button', { name: 'Resize list' });
    expect(sheet).toHaveAttribute('data-snap', 'half');
    fireEvent.click(handle);
    expect(sheet).toHaveAttribute('data-snap', 'full');
    fireEvent.click(handle);
    expect(sheet).toHaveAttribute('data-snap', 'peek');
    fireEvent.click(handle);
    expect(sheet).toHaveAttribute('data-snap', 'half');
    expect(screen.getByText('Tabs')).toBeInTheDocument();
    expect(screen.getByText('List')).toBeInTheDocument();
  });
});
