import { render, screen, cleanup, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import PayPage from '@/app/pay/[paymentId]/page';
import { paymentsApi } from '@/lib/api';

vi.mock('@/lib/api', () => ({
  paymentsApi: {
    getByReference: vi.fn(),
  },
}));

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <div data-testid="qrcode" data-value={value} />
  ),
}));

const mockGetByReference = vi.mocked(paymentsApi.getByReference);

const mockMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

describe('PayPage — stellarUri construction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('constructs standard web+stellar URI with amountXlm when present', async () => {
    mockGetByReference.mockResolvedValueOnce({
      data: {
        id: 'pay-001',
        reference: 'REF-001',
        amountUsd: 50.0,
        amountXlm: 250,
        status: 'pending',
        description: 'Order #123',
        stellarMemo: 'MEMO-ABC-123',
        stellarDepositAddress: 'GADDR1234567890ABCDEF',
        createdAt: new Date().toISOString(),
      },
    } as any);

    render(<PayPage params={{ paymentId: 'REF-001' }} />);

    const qrElement = await screen.findByTestId('qrcode');
    const uri = qrElement.getAttribute('data-value');

    const expectedUri =
      'web+stellar:pay?destination=GADDR1234567890ABCDEF&amount=250&memo=MEMO-ABC-123&memo_type=text';
    expect(uri).toBe(expectedUri);
  });

  it('never substitutes amountUsd into the stellarUri when amountXlm is omitted (#398)', async () => {
    mockGetByReference.mockResolvedValueOnce({
      data: {
        id: 'pay-002',
        reference: 'REF-002',
        amountUsd: 75.5,
        amountXlm: undefined,
        status: 'pending',
        description: 'USD-only payment',
        stellarMemo: 'MEMO-USD',
        stellarDepositAddress: 'GADDR9876543210ZYXWVU',
        createdAt: new Date().toISOString(),
      },
    } as any);

    render(<PayPage params={{ paymentId: 'REF-002' }} />);

    // A USD figure is not a valid crypto amount, so the QR/deep link must stay
    // hidden behind the "calculating exchange rate" placeholder instead.
    await waitFor(() => {
      expect(screen.getByTestId('crypto-amount-pending')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('qrcode')).not.toBeInTheDocument();
  });

  it('properly encodes special characters in memo and address', async () => {
    mockGetByReference.mockResolvedValueOnce({
      data: {
        id: 'pay-003',
        reference: 'REF-003',
        amountUsd: 10,
        amountXlm: 50,
        status: 'pending',
        description: 'Special chars',
        stellarMemo: 'Invoice & Note = 100% + VIP #1',
        stellarDepositAddress: 'GADDR?special=true&mode=live',
        createdAt: new Date().toISOString(),
      },
    } as any);

    render(<PayPage params={{ paymentId: 'REF-003' }} />);

    const qrElement = await screen.findByTestId('qrcode');
    const uri = qrElement.getAttribute('data-value');

    const expectedDestination = encodeURIComponent(
      'GADDR?special=true&mode=live'
    );
    const expectedMemo = encodeURIComponent('Invoice & Note = 100% + VIP #1');
    const expectedUri = `web+stellar:pay?destination=${expectedDestination}&amount=50&memo=${expectedMemo}&memo_type=text`;

    expect(uri).toBe(expectedUri);
  });

  it('encodes empty destination when stellarDepositAddress is missing', async () => {
    mockGetByReference.mockResolvedValueOnce({
      data: {
        id: 'pay-004',
        reference: 'REF-004',
        amountUsd: 15,
        amountXlm: 60,
        stellarMemo: 'MEMO-NO-ADDR',
        stellarDepositAddress: undefined,
        createdAt: new Date().toISOString(),
      },
    } as any);

    render(<PayPage params={{ paymentId: 'REF-004' }} />);

    const qrElement = await screen.findByTestId('qrcode');
    const uri = qrElement.getAttribute('data-value');

    const expectedUri =
      'web+stellar:pay?destination=&amount=60&memo=MEMO-NO-ADDR&memo_type=text';
    expect(uri).toBe(expectedUri);
  });

  it('falls back to the QR code when Freighter is not detected', async () => {
    mockGetByReference.mockResolvedValueOnce({
      data: {
        id: 'pay-005',
        reference: 'REF-005',
        amountUsd: 20,
        amountXlm: 80,
        status: 'pending',
        description: 'No wallet',
        stellarMemo: 'MEMO-NO-WALLET',
        stellarDepositAddress: 'GADDRFALLBACK0000000000',
        createdAt: new Date().toISOString(),
      },
    } as any);

    render(<PayPage params={{ paymentId: 'REF-005' }} />);

    // No Freighter extension is present in the test environment, so the
    // "Pay with Freighter" button must not render and the QR fallback must.
    await screen.findByTestId('qrcode');
    expect(screen.queryByTestId('pay-with-freighter')).not.toBeInTheDocument();
  });
});

describe('PayPage — mobile deep link (#1037)', () => {
  const payment = {
    id: 'pay-006',
    reference: 'REF-006',
    amountUsd: 25,
    amountXlm: 100,
    status: 'pending',
    description: 'Mobile deep link',
    stellarMemo: 'MEMO-MOBILE',
    stellarDepositAddress: 'GADDRMOBILE0000000000',
    createdAt: new Date().toISOString(),
  };

  const expectedUri =
    'web+stellar:pay?destination=GADDRMOBILE0000000000&amount=100&memo=MEMO-MOBILE&memo_type=text';

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetByReference.mockResolvedValue({ data: payment } as any);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders the deep link anchor on a mobile viewport', async () => {
    mockMatchMedia(true);

    render(<PayPage params={{ paymentId: 'REF-006' }} />);

    const link = await screen.findByTestId('stellar-deep-link');
    expect(link).toBeInTheDocument();
    expect(link.tagName).toBe('A');
  });

  it('points the deep link href at the payment stellarUri', async () => {
    mockMatchMedia(true);

    render(<PayPage params={{ paymentId: 'REF-006' }} />);

    const link = await screen.findByTestId('stellar-deep-link');
    expect(link).toHaveAttribute('href', expectedUri);
  });

  it('does not render the deep link anchor on a desktop viewport', async () => {
    mockMatchMedia(false);

    render(<PayPage params={{ paymentId: 'REF-006' }} />);

    await screen.findByTestId('qrcode');
    expect(screen.queryByTestId('stellar-deep-link')).not.toBeInTheDocument();
  });
});
