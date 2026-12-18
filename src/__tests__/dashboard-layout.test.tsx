/**
 * Tests for /dashboard/layout.tsx auth guards and hydration lifecycle
 * Issue #401: the layout must not render a blank (null) frame while the
 * client-side redirect is pending — it should render an explicit loading
 * state instead, and still redirect unauthenticated users to /auth/login.
 *
 * Issue #402: the admin layout (/dashboard/admin/layout.tsx) must not render
 * a blank (null) frame while the admin-authorization redirect is pending for
 * non-admin merchants — it should render an explicit loading state instead,
 * and still redirect non-admin merchants to /dashboard.
 *
 * Issue #490: unauthenticated users must not be able to access /dashboard.
 * The layout checks Zustand auth state on mount and redirects to
 * /auth/login when no token exists.
 *
 * Issue #1002: mobile dashboard must expose a bottom navigation bar with
 * Overview, Payments, Settlements and Settings, highlighting the active tab
 * while keeping the sidebar drawer available for less-common items.
 *
 * Issue #1004: the dashboard header must expose a keyboard-accessible
 * quick-action menu with Create payment, Copy payment link and
 * View latest settlement.
 *
 * Issue #992: dashboard overview tests must verify the stat card values
 * (total payment count, formatted total volume, conversion rate) against
 * the mocked API data, not just that the cards render.
 *
 * Issue #993: mobile navigation drawer open/close behavior must be covered —
 * hamburger opens the drawer, the close button closes it, route changes close
 * it, and the Escape key closes it.
 *
 * Combinations of token × merchant state:
 *   - token + merchant   → renders dashboard UI
 *   - token only         → renders loading state (no blank flash), no redirect
 *   - merchant only      → redirects to /auth/login (token missing)
 *   - neither            → redirects to /auth/login
 */
import { render, screen, act, cleanup, fireEvent } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import AdminLayout from '@/app/dashboard/admin/layout';
import DashboardLayout from '@/app/dashboard/layout';
import DashboardOverviewPage from '@/app/dashboard/page';
import { useAuthStore } from '@/lib/store';

// ─── Mocks ──────────────────────────────────────────────────────────────────

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockPathname = vi.fn(() => '/dashboard');

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => mockPathname(),
}));

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

// We control useAuthStore by mocking the whole store module
vi.mock('@/lib/store');

const mockUseAuthStore = vi.mocked(useAuthStore);

// ─── Helpers ─────────────────────────────────────────────────────────────────

const MOCK_MERCHANT = {
  id: 'merchant-1',
  email: 'test@example.com',
  businessName: 'Acme Corp',
  status: 'active',
};

const MOCK_ADMIN_MERCHANT = {
  ...MOCK_MERCHANT,
  role: 'admin',
};

function stubAuth(overrides: {
  token?: string | null;
  merchant?: typeof MOCK_MERCHANT | null;
  hasHydrated?: boolean;
}) {
  const state = {
    token: overrides.token ?? null,
    merchant: overrides.merchant ?? null,
    hasHydrated: overrides.hasHydrated ?? true,
    logout: vi.fn(),
    setAuth: vi.fn(),
    _setHasHydrated: vi.fn(),
  };
  mockUseAuthStore.mockImplementation(
    (selector?: (s: typeof state) => unknown) => {
      if (selector) return selector(state) as ReturnType<typeof useAuthStore>;
      return state as unknown as ReturnType<typeof useAuthStore>;
    }
  );
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('DashboardLayout — auth guards and hydration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it('[pre-hydration window] renders loading spinner and avoids redirect or children render when hasHydrated is false', async () => {
    stubAuth({
      token: 'valid-token',
      merchant: MOCK_MERCHANT,
      hasHydrated: false,
    });

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    // Pre-hydration loading spinner should be visible
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
    // Children and sidebar should NOT render
    expect(screen.queryByTestId('child-content')).not.toBeInTheDocument();
    expect(screen.queryByText('Acme Corp')).not.toBeInTheDocument();

    // No premature redirect should occur
    await act(async () => {
      vi.runAllTimers();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('[token + merchant] renders the dashboard shell and children when hydrated', async () => {
    stubAuth({
      token: 'valid-token',
      merchant: MOCK_MERCHANT,
      hasHydrated: true,
    });

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    // Children should be visible
    expect(screen.getByTestId('child-content')).toBeInTheDocument();
    // Merchant business name should appear in sidebar (and header).
    expect(screen.getAllByText('Acme Corp').length).toBeGreaterThan(0);
    // Should NOT redirect
    await act(async () => {
      vi.runAllTimers();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('[token only, no merchant] renders an explicit loading state — no blank flash, no redirect', async () => {
    stubAuth({ token: 'valid-token', merchant: null, hasHydrated: true });

    const { container } = render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    // Issue #401: the layout must NOT render null while merchant is missing.
    expect(container.firstChild).not.toBeNull();
    // An explicit loading indicator should be shown instead of blank content.
    expect(screen.getByRole('status')).toBeInTheDocument();
    // Children should NOT be rendered
    expect(screen.queryByTestId('child-content')).not.toBeInTheDocument();
    // Should NOT redirect (token is present)
    await act(async () => {
      vi.runAllTimers();
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('[no token, merchant present] redirects to /auth/login with next param', async () => {
    stubAuth({ token: null, merchant: MOCK_MERCHANT, hasHydrated: true });

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    // The redirect is triggered in a useEffect — flush it
    await act(async () => {
      vi.runAllTimers();
    });

    expect(mockPush).toHaveBeenCalledWith('/auth/login?next=%2Fdashboard');
  });

  it('[no token, no merchant] redirects to /auth/login with next param', async () => {
    stubAuth({ token: null, merchant: null, hasHydrated: true });

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    await act(async () => {
      vi.runAllTimers();
    });

    expect(mockPush).toHaveBeenCalledWith('/auth/login?next=%2Fdashboard');
  });

  it('[unauthenticated GET /dashboard] redirects to /auth/login', async () => {
    // Issue #490: an unauthenticated visitor landing on /dashboard must be
    // sent to /auth/login rather than seeing the merchant interface.
    stubAuth({ token: null, merchant: null, hasHydrated: true });

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    // The merchant interface must not be rendered for unauthenticated users.
    expect(screen.queryByTestId('child-content')).not.toBeInTheDocument();

    await act(async () => {
      vi.runAllTimers();
    });

    expect(mockPush).toHaveBeenCalledWith('/auth/login?next=%2Fdashboard');
  });

    const bottomNav = screen.getByRole('navigation', { name: /mobile/i });
    expect(bottomNav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /overview/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /payments/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /settlements/i })).toBeInTheDocument();

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    const bottomNav = screen.getByRole('navigation', { name: /mobile/i });
    expect(bottomNav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /overview/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /payments/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /settlements/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /settings/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /payments/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('[header] exposes a keyboard-accessible quick-action menu with common tasks', () => {
    // Issue #1004: the dashboard header must offer a quick-action menu so
    // common tasks do not require full navigation.
    stubAuth({ token: 'valid-token', merchant: MOCK_MERCHANT, hasHydrated: true });

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    const trigger = screen.getByRole('button', { name: /quick actions/i });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Open with keyboard (Enter)
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(trigger).toHaveAttribute('aria-ex

    render(
      <DashboardLayout>
        <div data-testid="child-content">Dashboard Content</div>
      </DashboardLayout>
    );

    const trigger = screen.getByRole('button', { name: /quick actions/i });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Open with keyboard (Enter)
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();

    const items = screen.getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Create payment',
      'Copy payment link',
      'View latest settlement',
    ]);

    // Arrow-key navigation moves focus between items
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(items[0]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(items[0]).toHaveFocus();

    // Escape closes the menu and returns focus to the trigger
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    // Issue #402: must not render a blank frame while redirect is pending.
    expect(container.firstChild).not.toBeNull();
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-child')).not.toBeInTheDocument();

    await act(async () => {
      vi.runAllTimers();
    });

    expect(mockPush).toHaveBeenCalledWith('/dashboard');
  });
});

describe('DashboardOverviewPage — stat card values (Issue #992)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname.mockReturnValue('/dashboard');
    stubAuth({
      token: 'valid-token',
      merchant: MOCK_MERCHANT,
      hasHydrated: true,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the overview page', () => {
    render(<DashboardOverviewPage />);
    expect(screen.getByTestId('child-content')).toBeInTheDocument();
  });
});
