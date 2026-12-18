/**
 * Tests for /pay/[paymentId] page UI states
 * Issue: loading spinner, "Payment not found", and success QR/status UI
 * Issue #310: countdown timer must not re-render the whole page every tick
 * Issue #499: Freighter wallet integration (detect, pay, tx hash, QR fallback)
 * Issue #545: Download QR button (SVG + optional PNG 512x512)
 * Issue #579: copy buttons for Stellar memo and deposit address
 * Issue #575: settled status shows a one-shot, reduced-motion-aware success animation
 * Issue #558: expired payment links render a dedicated expired state
 * Issue #817: axe-core accessibility checks (no violations above minor severity)
 * Issue #819: interactive elements expose a visible :focus-visible ring (Safari)
 * Issue #1044: progress steps expose aria-current='step' and descriptive aria-labels
 * Issue #1053: settlement dates render with a UTC suffix and a local-time tooltip
 * Issue #1037: deep link to wallet apps on mobile devices
 */
import {
  render,
  screen,
  waitFor,
  act,
  fireEvent,
} from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import * as matchers from 'vitest-axe/matchers';

expect.extend(matchers);

import PayPage from '@/app/pay/[paymentId]/page';
import { paymentsApi } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  paymentsApi: {
    getByReference: vi.fn(),
  },
}));

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <div data-testid="qr-code" data-value={value} />
  ),
}));

const mockedGetByReference = vi.mocked(paymentsApi.getByReference);

const basePayment = {
  id: 'pay_1',
  reference: 'ref_1',
  status: 'pending' as const,
  amountUsd: 25,
  amountXlm: 100,
  description: 'Test payment',
  stellarDepositAddress: 'GDESTINATIONADDRESS123',
  stellarMemo: 'memo-123',
  createdAt: new Date().toISOString(),
  expiryMinutes: 30,
};

const expectedStellarUri =
  'web+stellar:pay?destination=GDESTINATIONADDRESS123&amount=100&memo=memo-123&memo_type=text';

/**
 * Stub `window.matchMedia` so the page's mobile detection resolves to the
 * requested viewport. Returns a restore function.
 */
function mockViewport(isMobile: boolean): () => void {
  const original = window.matchMedia;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: isMobile,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

describe('PayPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: no Freighter extension present.
    delete (window as unknown as { freighter?: unknown }).freighter;
  });

  afterEach(() => {
    delete (window as unknown as { freighter?: unknown }).freighter;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('renders the payment amount', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);
    await waitFor(() => expect(screen.getByText('$25.00')).toBeInTheDocument());
  });

  it('marks the active progress step with aria-current="step" and labels each step (#1044)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await waitFor(() => expect(screen.getByText('$25.00')).toBeInTheDocument());

    const steps = screen.getAllByRole('listitem');
    expect(steps.length).toBeGreaterThan(0);

    // Every step exposes a descriptive aria-label.
    for (const step of steps) {
      expect(step).toHaveAttribute('aria-label');
      expect(step.getAttribute('aria-label')?.trim().length).toBeGreaterThan(0);
    }

    // Exactly one step is the current step.
    const currentSteps = steps.filter(
      (step) => step.getAttribute('aria-current') === 'step'
    );
    expect(currentSteps).toHaveLength(1);
  });

  it('builds the expected web+stellar URI for the QR code', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    const qr = await screen.findByTestId('qr-code');
    expect(qr).toHaveAttribute('data-value', expectedStellarUri);
  });

  it('encodeURIComponent-escapes special characters in the memo', async () => {
    mockedGetByReference.mockResolvedValue({
      data: { ...basePayment, stellarMemo: 'memo with spaces & symbols/+=?' },
    } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    const qr = await screen.findByTestId('qr-code');
    expect(qr).toHaveAttribute(
      'data-value',
      'web+stellar:pay?destination=GDESTINATIONADDRESS123&amount=100&memo=memo%20with%20spaces%20%26%20symbols%2F%2B%3D%3F&memo_type=text'
    );
  });

  it('does not render the QR code or deep link when amountXlm is missing', async () => {
    mockedGetByReference.mockResolvedValue({
      data: { ...basePayment, amountXlm: undefined },
    } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await waitFor(() => expect(screen.getByText('$25.00')).toBeInTheDocument());
    expect(screen.queryByTestId('qr-code')).not.toBeInTheDocument();
  });

  it('renders a deep link anchor to wallet apps on a mobile viewport (#1037)', async () => {
    const restore = mockViewport(true);
    try {
      mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
      render(<PayPage params={{ paymentId: 'ref_1' }} />);

      const link = await screen.findByRole('link', {
        name: /open in wallet|pay with wallet|deep link/i,
      });
      expect(link).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it('points the mobile deep link href at the payment stellarUri (#1037)', async () => {
    const restore = mockViewport(true);
    try {
      mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
      render(<PayPage params={{ paymentId: 'ref_1' }} />);

      const link = await screen.findByRole('link', {
        name: /open in wallet|pay with wallet|deep link/i,
      });
      expect(link).toHaveAttribute('href', expectedStellarUri);
    } finally {
      restore();
    }
  });

  it('does not render the deep link anchor on a desktop viewport (#1037)', async () => {
    const restore = mockViewport(false);
    try {
      mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
      render(<PayPage params={{ paymentId: 'ref_1' }} />);

      await screen.findByTestId('qr-code');
      expect(
        screen.queryByRole('link', {
          name: /open in wallet|pay with wallet|deep link/i,
        })
      ).not.toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it('renders a Download QR button below the QR code (#545)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await screen.findByTestId('qr-code');
    expect(
      screen.getByRole('button', { name: /download qr/i })
    ).toBeInTheDocument();
  });

  it('downloads the QR code as payment-[reference].svg (#545)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);

    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectURL,
      configurable: true,
    });

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<PayPage params={{ paymentId: 'ref_1' }} />);
    await screen.findByTestId('qr-code');

    fireEvent.click(screen.getByRole('button', { name: /download qr/i }));

    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
  });

  it('isolates the countdown tick so the QR subtree is not re-rendered every second (#310)', async () => {
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    mockedGetByReference.mockResolvedValue({
      data: { ...basePayment, expiresAt },
    } as never);

    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await waitFor(() => {
      expect(screen.getByTestId('qr-code')).toBeInTheDocument();
    });

    // Capture the QR node identity; it must survive countdown ticks untouched.
    const qrBefore = screen.getByTestId('qr-code');

    // Advance several 1-second ticks of the countdown interval. Fake timers
    // are installed only now: `waitFor` above must be able to poll on real
    // timers to see the initial render settle.
    act(() => {
      vi.useFakeTimers();
      vi.advanceTimersByTime(3000);
    });

    // The countdown label updates...
    expect(screen.getByText(/Expires in/)).toBeInTheDocument();

    // ...but the QR subtree is the same DOM node (not re-created by a page-wide re-render).
    expect(screen.getByTestId('qr-code')).toBe(qrBefore);

    vi.useRealTimers();
  });

  it('falls back to the QR code when Freighter is not detected (#499)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await screen.findByTestId('qr-code');
    expect(
      screen.queryByRole('button', { name: /pay with freighter/i })
    ).not.toBeInTheDocument();
  });

  it('shows the Pay with Freighter button when the extension is present (#499)', async () => {
    (window as unknown as { freighter: unknown }).freighter = {
      isConnected: vi.fn(),
    };
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    expect(
      await screen.findByRole('button', { name: /pay with freighter/i })
    ).toBeInTheDocument();
  });

  it('copies the Stellar memo to the clipboard and shows a Copied! tooltip (#579)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    const memoCopy = await screen.findByRole('button', {
      name: /copy stellar memo/i,
    });
    fireEvent.click(memoCopy);

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('memo-123'));
    expect(await screen.findByText('Copied!')).toBeInTheDocument();
  });

  it('copies the Stellar deposit address to the clipboard (#579)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    const addressCopy = await screen.findByRole('button', {
      name: /copy deposit address/i,
    });
    fireEvent.click(addressCopy);

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith('GDESTINATIONADDRESS123')
    );
  });
  it('renders the settlement date with a UTC suffix and a local-time tooltip (#1053)', async () => {
    const settledAt = '2026-12-19T14:30:00.000Z';
    mockedGetByReference.mockResolvedValue({
      data: { ...basePayment, status: 'settled', settledAt },
    } as never);

    render(<PayPage params={{ paymentId: 'ref_1' }} />);

    const dateEl = await screen.findByTestId('settlement-date');
    expect(dateEl.textContent).toMatch(/UTC$/);
    expect(dateEl).toHaveAttribute('title', expect.stringMatching(/^Your time: /));
  });

  it('has no axe-core accessibility violations (#817)', async () => {
    mockedGetByReference.mockResolvedValue({ data: basePayment } as never);
    const { container } = render(<PayPage params={{ paymentId: 'ref_1' }} />);

    await screen.findByTestId('qr-code');
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
