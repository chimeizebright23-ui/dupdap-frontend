'use client';

import { QrCode, Link2, Layers } from 'lucide-react';

export type PaymentOrigin = 'qr' | 'link' | 'batch';

export const PAYMENT_ORIGIN_LABELS: Record<PaymentOrigin, string> = {
  qr: 'QR payment',
  link: 'Payment link',
  batch: 'Batch payment',
};

export const PAYMENT_ORIGIN_ICONS: Record<PaymentOrigin, typeof QrCode> = {
  qr: QrCode,
  link: Link2,
  batch: Layers,
};

export function PaymentOriginIcon({ origin }: { origin: PaymentOrigin }) {
  const Icon = PAYMENT_ORIGIN_ICONS[origin];
  return (
    <span title={PAYMENT_ORIGIN_LABELS[origin]} aria-label={PAYMENT_ORIGIN_LABELS[origin]}>
      <Icon className="h-4 w-4" />
    </span>
  );
}

interface PaymentFiltersProps {
  origin: PaymentOrigin | 'all';
  onOriginChange: (origin: PaymentOrigin | 'all') => void;
}

export default function PaymentFilters({ origin, onOriginChange }: PaymentFiltersProps) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="payment-origin-filter" className="text-sm text-muted-foreground">
        Origin
      </label>
      <select
        id="payment-origin-filter"
        value={origin}
        onChange={(e) => onOriginChange(e.target.value as PaymentOrigin | 'all')}
        className="rounded-md border px-2 py-1 text-sm"
      >
        <option value="all">All origins</option>
        <option value="qr">QR payment</option>
        <option value="link">Payment link</option>
        <option value="batch">Batch payment</option>
      </select>
    </div>
  );
}
