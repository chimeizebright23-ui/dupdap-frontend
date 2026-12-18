'use client';

import { useMemo, useState } from 'react';
import { QrCode, Link2, Layers } from 'lucide-react';

type PaymentOrigin = 'qr' | 'link' | 'batch';

interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  origin: PaymentOrigin;
  createdAt: string;
}

const ORIGIN_META: Record<PaymentOrigin, { label: string; Icon: typeof QrCode }> = {
  qr: { label: 'QR payment', Icon: QrCode },
  link: { label: 'Payment link', Icon: Link2 },
  batch: { label: 'Batch payment', Icon: Layers },
};

const ORIGIN_FILTERS: { value: PaymentOrigin | 'all'; label: string }[] = [
  { value: 'all', label: 'All origins' },
  { value: 'qr', label: 'QR payment' },
  { value: 'link', label: 'Payment link' },
  { value: 'batch', label: 'Batch payment' },
];

export default function PaymentsPage() {
  const [originFilter, setOriginFilter] = useState<PaymentOrigin | 'all'>('all');
  const [payments] = useState<Payment[]>([]);

  const filteredPayments = useMemo(
    () =>
      originFilter === 'all'
        ? payments
        : payments.filter((payment) => payment.origin === originFilter),
    [payments, originFilter],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Payments</h1>
      </div>

      <div className="rounded-lg border p-4">
        <div className="flex flex-wrap items-center gap-4">
          <label htmlFor="origin-filter" className="text-sm font-medium">
            Payment origin
          </label>
          <select
            id="origin-filter"
            value={originFilter}
            onChange={(event) =>
              setOriginFilter(event.target.value as PaymentOrigin | 'all')
            }
            className="rounded-md border px-3 py-1.5 text-sm"
          >
            {ORIGIN_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-3 font-medium">Payment</th>
              <th className="px-4 py-3 font-medium">Origin</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No payments found.
                </td>
              </tr>
            ) : (
              filteredPayments.map((payment) => {
                const { label, Icon } = ORIGIN_META[payment.origin];
                return (
                  <tr key={payment.id} className="border-b last:border-b-0">
                    <td className="px-4 py-3 font-mono text-xs">{payment.id}</td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center justify-center"
                        title={label}
                        aria-label={label}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {payment.amount} {payment.currency}
                    </td>
                    <td className="px-4 py-3">{payment.status}</td>
                    <td className="px-4 py-3">{payment.createdAt}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
