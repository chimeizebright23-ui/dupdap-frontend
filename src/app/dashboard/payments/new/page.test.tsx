import { render, screen, fireEvent } from '@testing-library/react';
import NewPaymentPage from './page';

describe('NewPaymentPage amount validation', () => {
  const getAmountInput = () =>
    screen.getByLabelText(/amount/i) as HTMLInputElement;

  it('accepts an amount of 1,000,000.00', () => {
    render(<NewPaymentPage />);
    const input = getAmountInput();
    fireEvent.change(input, { target: { value: '1000000.00' } });
    fireEvent.blur(input);

    expect(input.value).toBe('1000000.00');
    expect(screen.queryByText(/amount/i, { selector: '[role="alert"]' })).toBeNull();
  });

  it('shows an inline error for an amount of 1,000,000.01', () => {
    render(<NewPaymentPage />);
    const input = getAmountInput();
    fireEvent.change(input, { target: { value: '1000000.01' } });
    fireEvent.blur(input);

    expect(screen.getByRole('alert')).toHaveTextContent(/amount/i);
  });

  it('shows an inline error for a negative amount', () => {
    render(<NewPaymentPage />);
    const input = getAmountInput();
    fireEvent.change(input, { target: { value: '-10.00' } });
    fireEvent.blur(input);

    expect(screen.getByRole('alert')).toHaveTextContent(/amount/i);
  });

  it('shows an inline error for a zero amount', () => {
    render(<NewPaymentPage />);
    const input = getAmountInput();
    fireEvent.change(input, { target: { value: '0' } });
    fireEvent.blur(input);

    expect(screen.getByRole('alert')).toHaveTextContent(/amount/i);
  });
});
