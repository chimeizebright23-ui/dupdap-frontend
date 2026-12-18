import { render, screen, fireEvent } from '@testing-library/react';
import { PaymentForm } from './PaymentForm';

describe('PaymentForm amount validation', () => {
  const renderForm = () => {
    render(<PaymentForm onSubmit={jest.fn()} />);
    return screen.getByLabelText(/amount/i) as HTMLInputElement;
  };

  it('accepts an amount of 1,000,000.00', () => {
    const amountInput = renderForm();
    fireEvent.change(amountInput, { target: { value: '1000000.00' } });
    fireEvent.blur(amountInput);

    expect(amountInput.value).toBe('1000000.00');
    expect(screen.queryByText(/must not exceed/i)).not.toBeInTheDocument();
  });

  it('shows an inline error for an amount of 1,000,000.01', () => {
    const amountInput = renderForm();
    fireEvent.change(amountInput, { target: { value: '1000000.01' } });
    fireEvent.blur(amountInput);

    expect(screen.getByText(/must not exceed/i)).toBeInTheDocument();
  });

  it('shows an inline error for a negative amount', () => {
    const amountInput = renderForm();
    fireEvent.change(amountInput, { target: { value: '-1.00' } });
    fireEvent.blur(amountInput);

    expect(screen.getByText(/must be greater than/i)).toBeInTheDocument();
  });

  it('shows an inline error for a zero amount', () => {
    const amountInput = renderForm();
    fireEvent.change(amountInput, { target: { value: '0.00' } });
    fireEvent.blur(amountInput);

    expect(screen.getByText(/must be greater than/i)).toBeInTheDocument();
  });
});
