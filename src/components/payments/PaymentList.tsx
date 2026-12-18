import React, { useState } from 'react';
import { Payment } from '../../types/payment';
import { formatCurrency, formatDate } from '../../utils/format';
import { StatusBadge } from './StatusBadge';

interface PaymentListProps {
  payments: Payment[];
  onSelect?: (payment: Payment) => void;
}

export const PaymentList: React.FC<PaymentListProps> = ({ payments, onSelect }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyReference = async (payment: Payment) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payment.reference);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = payment.reference;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedId(payment.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === payment.id ? null : current));
      }, 1500);
    } catch {
      // Clipboard access may be unavailable; fail silently.
    }
  };

  const handleReferenceKeyDown = (
    event: React.KeyboardEvent<HTMLSpanElement>,
    payment: Payment
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      void handleCopyReference(payment);
    }
  };

  if (!payments.length) {
    return (
      <div className="payment-list payment-list--empty">
        <p>No payments found.</p>
      </div>
    );
  }

  return (
    <div className="payment-list">
      <table className="payment-list__table">
        <thead>
          <tr>
            <th>Reference</th>
            <th>Customer</th>
            <th>Amount</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr
              key={payment.id}
              className="payment-list__row"
              onClick={() => onSelect?.(payment)}
            >
              <td>
                <span
                  className="payment-list__reference"
                  role="button"
                  tabIndex={0}
                  title={copiedId === payment.id ? 'Copied!' : 'Click to copy'}
                  aria-label={`Copy payment reference ${payment.reference}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleCopyReference(payment);
                  }}
                  onKeyDown={(event) => {
                    event.stopPropagation();
                    handleReferenceKeyDown(event, payment);
                  }}
                >
                  {payment.reference}
                  {copiedId === payment.id && (
                    <span className="payment-list__copied-tooltip" role="status">
                      Copied!
                    </span>
                  )}
                </span>
              </td>
              <td>{payment.customerName}</td>
              <td>{formatCurrency(payment.amount, payment.currency)}</td>
              <td>
                <StatusBadge status={payment.status} />
              </td>
              <td>{formatDate(payment.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
