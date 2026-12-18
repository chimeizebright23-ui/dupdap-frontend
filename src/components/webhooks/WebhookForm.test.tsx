import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import WebhookForm from './WebhookForm';

describe('WebhookForm select-all events', () => {
  it('selects all events when the select-all checkbox is checked', () => {
    render(<WebhookForm />);

    const selectAll = screen.getByLabelText(/subscribe to all events/i);
    fireEvent.click(selectAll);

    const eventCheckboxes = screen
      .getAllByRole('checkbox')
      .filter((cb) => cb !== selectAll);

    expect(eventCheckboxes.length).toBeGreaterThan(0);
    eventCheckboxes.forEach((cb) => {
      expect(cb).toBeChecked();
    });
  });

  it('deselects select-all when an individual event is unchecked', () => {
    render(<WebhookForm />);

    const selectAll = screen.getByLabelText(/subscribe to all events/i);
    fireEvent.click(selectAll);
    expect(selectAll).toBeChecked();

    const eventCheckboxes = screen
      .getAllByRole('checkbox')
      .filter((cb) => cb !== selectAll);

    fireEvent.click(eventCheckboxes[0]);

    expect(selectAll).not.toBeChecked();
    expect(eventCheckboxes[0]).not.toBeChecked();
  });
});
