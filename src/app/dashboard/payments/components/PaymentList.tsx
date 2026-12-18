'use client';

import { useMemo, useState } from 'react';

export type PaymentOrigin = 'qr' | 'link' | 'batch';

export interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  origin?: PaymentOrigin;
  description?: string;
}

interface PaymentListProps {
  payments: Payment[];
}

const ORIGIN_META: Record<PaymentOrigin, { label: string; icon: JSX.Element }> = {
  qr: {
    label: 'QR payment',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" />
      </svg>
    ),
  },
  link: {
    label: 'Payment link',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93" />
        <path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07" />
      </svg>
    ),
  },
  batch: {
    label: 'Batch payment',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
        <rect x="3" y="4" width="18" height="4" rx="1" />
        <rect x="3" y="10" width="18" height="4" rx="1" />
        <rect x="3" y="16" width="18" height="4" rx="1" />
      </svg>
    ),
  },
};

const ORIGIN_FILTERS: Array<{ value: 'all' | PaymentOrigin; label: string }> = [
  { value: 'all', label: 'All origins' },
  { value: 'qr', label: 'QR payment' },
  { value: 'link', label: 'Payment link' },
  { value: 'batch', label: 'Batch payment' },
];

export default function PaymentList({ payments }: PaymentListProps) {
  const [originFilter, setOriginFilter] = useState<'all' | PaymentOrigin>('all');

  const filteredPayments = useMemo(() => {
    if (originFilter === 'all') return payments;
    return payments.filter((payment) => payment.origin === originFilter);
  }, [payments, originFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="payment-origin-filter" className="text-sm font-medium text-gray-700">
          Payment origin
        </label>
        <select
          id="payment-origin-filter"
          value={originFilter}
          onChange={(event) => setOriginFilter(event.target.value as 'all' | PaymentOrigin)}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900"
        >
          {ORIGIN_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
        {filteredPayments.length === 0 ? (
          <li className="px-4 py-6 text-center text-sm text-gray-500">No payments found.</li>
        ) : (
          filteredPayments.map((payment) => {
            const origin = payment.origin ? ORIGIN_META[payment.origin] : null;
            return (
              <li key={payment.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex items-center gap-3">
                  {origin ? (
                    <span
                      className="inline-flex items-center text-gray-500"
                      title={origin.label}
                      aria-label={origin.label}
                    >
                      {origin.icon}
                    </span>
                  ) : null}
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {payment.description || payment.id}
                    </p>
                    <p className="text-xs text-gray-500">{payment.createdAt}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {payment.amount} {payment.currency}
                  </p>
                  <p className="text-xs text-gray-500">{payment.status}</p>
                </div>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
