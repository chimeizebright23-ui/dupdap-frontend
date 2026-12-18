import { useCallback, useEffect, useRef, useState } from 'react';

export interface PaymentRowProps {
  id: string;
  reference: string;
  amount: string;
  status: string;
  createdAt: string;
  onSelect?: (id: string) => void;
}

export function PaymentRow({ id, reference, amount, status, createdAt, onSelect }: PaymentRowProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const copyReference = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(reference);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = reference;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }, [reference]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        void copyReference();
      }
    },
    [copyReference],
  );

  return (
    <tr>
      <td>
        <button
          type="button"
          onClick={() => void copyReference()}
          onKeyDown={handleKeyDown}
          aria-label={`Copy payment reference ${reference}`}
          title={copied ? 'Copied!' : 'Click to copy'}
          className="payment-reference-copy"
        >
          {reference}
          {copied && (
            <span role="status" aria-live="polite" className="payment-reference-tooltip">
              Copied!
            </span>
          )}
        </button>
      </td>
      <td>{amount}</td>
      <td>{status}</td>
      <td>{createdAt}</td>
      <td>
        {onSelect && (
          <button type="button" onClick={() => onSelect(id)}>
            View
          </button>
        )}
      </td>
    </tr>
  );
}

export default PaymentRow;
