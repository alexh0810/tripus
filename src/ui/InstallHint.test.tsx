import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shouldShowInstallBanner } from '../platform/install';
import { InstallHint } from './InstallHint';

vi.mock('../platform/install', () => ({ shouldShowInstallBanner: vi.fn((dismissed: boolean) => !dismissed) }));

beforeEach(() => {
  localStorage.clear();
  vi.mocked(shouldShowInstallBanner).mockImplementation((dismissed: boolean) => !dismissed);
});

describe('InstallHint', () => {
  it('shows until dismissed, and stays dismissed', async () => {
    const { unmount } = render(<InstallHint />);
    expect(screen.getByText(/Add to Home Screen/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
    unmount();
    render(<InstallHint />);
    expect(shouldShowInstallBanner).toHaveBeenLastCalledWith(true);
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
  });

  it('is hidden when the platform rules say so (installed, or not iOS)', () => {
    vi.mocked(shouldShowInstallBanner).mockReturnValue(false);
    render(<InstallHint />);
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
    expect(screen.queryByText(/Add to Home Screen/)).toBeNull();
  });
});
