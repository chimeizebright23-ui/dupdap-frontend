import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DashboardLayout from '@/app/dashboard/layout';
import { useAuthStore } from '@/lib/store';

/**
 * Issue #358: the dashboard layout's active-nav check used a bare
 * `pathname.startsWith(href)`, which highlights a nav item for any route that
 * merely shares its string prefix (e.g. /dashboard/settlements-export). The
 * check must respect path-segment boundaries, trailing slashes, and query
 * strings.
 */

let mockPathname = '/dashboard';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  usePathname: () => mockPathname,
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    'aria-current'?: React.AriaAttributes['aria-current'];
  }) => (
    <a href={href} aria-current={rest['aria-current']}>
      {children}
    </a>
  ),
}));

vi.mock('@/lib/store');
const mockUseAuthStore = vi.mocked(useAuthStore);

function stubAuth() {
  const state = {
    token: 'valid-token',
    merchant: {
      id: 'm1',
      email: 'a@b.c',
      businessName: 'Acme Corp',
      status: 'active',
    },
    hasHydrated: true,
    logout: vi.fn(),
    setAuth: vi.fn(),
    _setHasHydrated: vi.fn(),
  };
  mockUseAuthStore.mockImplementation(
    (selector?: (s: typeof state) => unknown) =>
      selector
        ? (selector(state) as ReturnType<typeof useAuthStore>)
        : (state as never)
  );
}

/** All nav links currently marked as the current page, by their text. */
function currentNavItems(): string[] {
  return screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent?.trim() ?? '');
}

describe('DashboardLayout — nav active state (#358)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/dashboard';
    stubAuth();
  });

  afterEach(cleanup);

  const renderAt = (pathname: string) => {
    mockPathname = pathname;
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
  };

  it('marks only the exact "Overview" item on /dashboard', () => {
    renderAt('/dashboard');
    expect(currentNavItems()).toEqual(['Overview']);
  });

  it('marks "Settlements" on a settlement detail route', () => {
    renderAt('/dashboard/settlements/abc123');
    expect(currentNavItems()).toEqual(['Settlements']);
  });

  it('does not mark "Settlements" for a sibling route sharing the prefix (#358)', () => {
    renderAt('/dashboard/settlements-export');
    expect(currentNavItems()).toEqual([]);
  });

  it('does not mark "Settings" for /dashboard/settings-advanced (#358)', () => {
    renderAt('/dashboard/settings-advanced');
    expect(currentNavItems()).toEqual([]);
  });

  it('tolerates a trailing slash and a query string (#358)', () => {
    renderAt('/dashboard/payments/?tab=open');
    expect(currentNavItems()).toEqual(['Payments']);
  });

  it('does not mark "Admin Settlements" for a non-admin merchant on the admin route', () => {
    renderAt('/dashboard/admin/settlements');
    // The link is filtered out of the nav entirely for non-admin merchants.
    expect(screen.queryByText('Admin Settlements')).not.toBeInTheDocument();
  });
});

describe('DashboardLayout — header quick-action menu (#1004)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/dashboard';
    stubAuth();
  });

  afterEach(cleanup);

  const renderDashboard = () => {
    render(
      <DashboardLayout>
        <div data-testid="child-content">Content</div>
      </DashboardLayout>
    );
  };

  it('renders the quick-action menu items when opened', () => {
    renderDashboard();
    const trigger = screen.getByRole('button', { name: /quick actions/i });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    const items = screen.getAllByRole('menuitem').map((el) => el.textContent?.trim());
    expect(items).toEqual(['Create payment', 'Copy payment link', 'View latest settlement']);
  });

  it('opens with Enter and closes with Escape, returning focus to the trigger', () => {
    renderDashboard();
    const trigger = screen.getByRole('button', { name: /quick actions/i });
    trigger.focus();

    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('supports arrow-key navigation between menu items', () => {
    renderDashboard();
    const trigger = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(trigger);

    const items = screen.getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();

    fireEvent.keyDown(items[0], { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();

    fireEvent.keyDown(items[1], { key: 'ArrowUp' });
    expect(items[0]).toHaveFocus();
  });
});
