'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';

import { getErrorMessage } from '@/lib/errors';
import { paymentsApi } from '@/lib/api/payments';

const DESCRIPTION_MAX_LENGTH = 500;
const AMOUNT_MAX = 1_000_000;

export default function NewPaymentPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [recipient, setRecipient] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const descriptionTooLong = description.length > DESCRIPTION_MAX_LENGTH;

  const parsedAmount = amount.trim() === '' ? NaN : Number(amount);
  const amountError =
    amount.trim() === ''
      ? null
      : Number.isNaN(parsedAmount)
        ? 'Enter a valid amount'
        : parsedAmount <= 0
          ? 'Amount must be greater than 0'
          : parsedAmount > AMOUNT_MAX
            ? 'Amount cannot exceed 1,000,000.00'
            : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (descriptionTooLong || amountError) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, description, recipient }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Failed to create payment');
      }
      await queryClient.invalidateQueries({ queryKey: paymentsApi.list().queryKey });
      router.push('/dashboard/payments');
    } catch (err) {
      setError(getErrorMessage(err) ?? 'Failed to create payment');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg p-6">
      <h1 className="mb-6 text-2xl font-semibold">New Payment</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="recipient" className="mb-1 block text-sm font-medium">
            Recipient
          </label>
          <input
            id="recipient"
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
        </div>

        <div>
          <label htmlFor="amount" className="mb-1 block text-sm font-medium">
            Amount
          </label>
          <input
            id="amount"
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded border px-3 py-2"
            required
          />
          {amountError && (
            <p className="mt-1 text-sm text-red-600">{amountError}</p>
          )}
        </div>

        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={DESCRIPTION_MAX_LENGTH}
            rows={3}
            className="w-full rounded border px-3 py-2"
          />
          <div
            className={`mt-1 text-right text-xs ${
              descriptionTooLong ? 'text-red-600' : 'text-gray-500'
            }`}
          >
            {description.length} / {DESCRIPTION_MAX_LENGTH}
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="rounded border px-4 py-2"
          >
            Preview
          </button>
          <button
            type="submit"
            disabled={submitting || descriptionTooLong || !!amountError}
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create Payment'}
          </button>
        </div>
      </form>

      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Payment preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Payment Preview</h2>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>
            <div className="space-y-3 text-center">
              <p className="text-sm text-gray-500">Pay {recipient || 'merchant'}</p>
              <p className="text-3xl font-bold">
                {amount ? `$${amount}` : '$0.00'}
              </p>
              {description && (
                <p className="text-sm text-gray-600">{description}</p>
              )}
              <div className="mx-auto flex h-40 w-40 items-center justify-center rounded border bg-gray-100 text-xs text-gray-500">
                QR Code
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
