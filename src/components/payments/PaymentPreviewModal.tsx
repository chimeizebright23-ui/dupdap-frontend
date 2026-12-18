'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface PaymentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  amount: string | number;
  currency?: string;
  merchantName: string;
  description?: string;
  paymentLink?: string;
}

export default function PaymentPreviewModal({
  open,
  onClose,
  amount,
  currency = 'USD',
  merchantName,
  description,
  paymentLink,
}: PaymentPreviewModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const numericAmount = Number(amount);
  const formattedAmount = Number.isFinite(numericAmount)
    ? numericAmount.toLocaleString(undefined, {
        style: 'currency',
        currency,
      })
    : String(amount ?? '');

  const qrValue = paymentLink || `pay:${merchantName}:${amount}`;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    QRCode.toDataURL(qrValue, { width: 200, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, qrValue]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Payment page preview"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Payment Preview</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close preview"
          >
            ×
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-gray-500">Pay {merchantName}</p>
          <p className="text-3xl font-bold" data-testid="preview-amount">
            {formattedAmount}
          </p>
          {description ? (
            <p className="text-sm text-gray-600">{description}</p>
          ) : null}
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Payment QR code"
              className="h-48 w-48"
              data-testid="preview-qr"
            />
          ) : (
            <div
              className="flex h-48 w-48 items-center justify-center rounded border border-dashed text-xs text-gray-400"
              data-testid="preview-qr-placeholder"
            >
              QR code
            </div>
          )}
          <p className="text-xs text-gray-400">
            This is a preview. No payment has been created.
          </p>
        </div>
      </div>
    </div>
  );
}
