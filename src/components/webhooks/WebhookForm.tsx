'use client';

import { useState } from 'react';

const AVAILABLE_EVENTS = [
  'payment.created',
  'payment.completed',
  'payment.failed',
  'payment.refunded',
  'subscription.created',
  'subscription.cancelled',
];

export interface WebhookFormProps {
  onSubmit?: (data: { url: string; events: string[] }) => void;
  initialUrl?: string;
  initialEvents?: string[];
}

export default function WebhookForm({
  onSubmit,
  initialUrl = '',
  initialEvents = [],
}: WebhookFormProps) {
  const [url, setUrl] = useState(initialUrl);
  const [events, setEvents] = useState<string[]>(initialEvents);

  const allSelected =
    AVAILABLE_EVENTS.length > 0 &&
    AVAILABLE_EVENTS.every((event) => events.includes(event));

  const handleSelectAll = (checked: boolean) => {
    setEvents(checked ? [...AVAILABLE_EVENTS] : []);
  };

  const handleEventToggle = (event: string, checked: boolean) => {
    setEvents((prev) =>
      checked ? [...prev, event] : prev.filter((e) => e !== event)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.({ url, events });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="webhook-url" className="block text-sm font-medium">
          Endpoint URL
        </label>
        <input
          id="webhook-url"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          className="mt-1 block w-full rounded border px-3 py-2"
        />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Events</legend>

        <label className="mt-2 flex items-center gap-2">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={(e) => handleSelectAll(e.target.checked)}
          />
          <span>Subscribe to all events</span>
        </label>

        <div className="mt-2 space-y-1">
          {AVAILABLE_EVENTS.map((event) => (
            <label key={event} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={events.includes(event)}
                onChange={(e) => handleEventToggle(event, e.target.checked)}
              />
              <span>{event}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        className="rounded bg-blue-600 px-4 py-2 text-white"
      >
        Save Webhook
      </button>
    </form>
  );
}
