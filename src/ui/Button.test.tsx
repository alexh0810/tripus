import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, IconButton } from './Button';

describe('Button', () => {
  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Start the quest</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Start the quest' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('sinks on press', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass('active:translate-y-1', 'active:shadow-none');
  });

  it('renders a new-tab link when given href', () => {
    render(<Button variant="maps" href="https://example.com/x">Open in Google Maps</Button>);
    const link = screen.getByRole('link', { name: 'Open in Google Maps' });
    expect(link).toHaveAttribute('href', 'https://example.com/x');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('does not fire when disabled', async () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('IconButton', () => {
  it('uses the label as accessible name', async () => {
    const onClick = vi.fn();
    render(<IconButton label="Back to map" onClick={onClick}><span /></IconButton>);
    await userEvent.click(screen.getByRole('button', { name: 'Back to map' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
