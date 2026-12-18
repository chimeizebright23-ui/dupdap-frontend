import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const pushMock = vi.fn();
const backMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    back: backMock,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/dashboard/notifications',
  useSearchParams: () => new URLSearchParams(),
}));

import NotificationsPage from './page';

describe('Notifications preferences unsaved changes flow', () => {
  beforeEach(() => {
    pushMock.mockReset();
    backMock.mockReset();
  });

  it('shows a confirmation dialog when navigating away with unsaved changes', async () => {
    render(<NotificationsPage />);

    const toggle = await screen.findByRole('switch', { name: /email notifications/i });
    fireEvent.click(toggle);

    const backLink = screen.getByRole('link', { name: /back/i });
    fireEvent.click(backLink);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument();
  });

  it('discards changes when confirming navigation', async () => {
    render(<NotificationsPage />);

    const toggle = await screen.findByRole('switch', { name: /email notifications/i });
    const initialChecked = toggle.getAttribute('aria-checked');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).not.toBe(initialChecked);

    fireEvent.click(screen.getByRole('link', { name: /back/i }));
    const dialog = await screen.findByRole('dialog');

    const confirmButton = screen.getByRole('button', { name: /discard|leave|confirm/i });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalled();
    });
    expect(dialog).not.toBeInTheDocument();
  });

  it('keeps the user on the page with changes intact when cancelling navigation', async () => {
    render(<NotificationsPage />);

    const toggle = await screen.findByRole('switch', { name: /email notifications/i });
    const initialChecked = toggle.getAttribute('aria-checked');
    fireEvent.click(toggle);
    const changedChecked = toggle.getAttribute('aria-checked');
    expect(changedChecked).not.toBe(initialChecked);

    fireEvent.click(screen.getByRole('link', { name: /back/i }));
    await screen.findByRole('dialog');

    const cancelButton = screen.getByRole('button', { name: /cancel|stay/i });
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.getByRole('switch', { name: /email notifications/i }).getAttribute('aria-checked')).toBe(changedChecked);
  });
});
