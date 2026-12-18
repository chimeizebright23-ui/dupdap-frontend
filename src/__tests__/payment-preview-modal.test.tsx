import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import PaymentPreviewModal from '@/components/PaymentPreviewModal';

describe('PaymentPreviewModal', () => {
  const formValues = {
    amount: '42.50',
    merchantName: 'Acme Coffee',
    paymentUrl: 'https://pay.example.com/pay/abc-123',
  };

  it('renders the preview with the entered form values', () => {
    render(
      <PaymentPreviewModal
        open
        onClose={jest.fn()}
        amount={formValues.amount}
        merchantName={formValues.merchantName}
        paymentUrl={formValues.paymentUrl}
      />
    );

    expect(screen.getByText('Acme Coffee')).toBeInTheDocument();
    expect(screen.getByText(/42\.50/)).toBeInTheDocument();
    expect(screen.getByTestId('payment-preview-qr')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    render(
      <PaymentPreviewModal
        open={false}
        onClose={jest.fn()}
        amount={formValues.amount}
        merchantName={formValues.merchantName}
        paymentUrl={formValues.paymentUrl}
      />
    );

    expect(screen.queryByText('Acme Coffee')).not.toBeInTheDocument();
  });

  it('calls onClose when the close button is clicked', () => {
    const onClose = jest.fn();
    render(
      <PaymentPreviewModal
        open
        onClose={onClose}
        amount={formValues.amount}
        merchantName={formValues.merchantName}
        paymentUrl={formValues.paymentUrl}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
