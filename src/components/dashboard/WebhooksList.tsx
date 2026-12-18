'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { webhooksApi } from '@/lib/api/webhooks';
import type { Webhook } from '@/types/webhook';

interface WebhooksListProps {
  webhooks: Webhook[];
}

export function WebhooksList({ webhooks }: WebhooksListProps) {
  const [testingId, setTestingId] = useState<string | null>(null);

  const handleSendTestEvent = async (webhook: Webhook) => {
    setTestingId(webhook.id);
    try {
      await webhooksApi.test(webhook.id);
      toast.success('Test event sent — check your endpoint logs');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to send test event';
      toast.error(message);
    } finally {
      setTestingId(null);
    }
  };

  if (!webhooks.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No webhooks configured yet.
      </p>
    );
  }

  return (
    <ul className="divide-y rounded-md border">
      {webhooks.map((webhook) => (
        <li
          key={webhook.id}
          className="flex items-center justify-between gap-4 p-4"
        >
          <div className="min-w-0">
            <p className="truncate font-medium">{webhook.url}</p>
            {webhook.description ? (
              <p className="truncate text-sm text-muted-foreground">
                {webhook.description}
              </p>
            ) : null}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSendTestEvent(webhook)}
            disabled={testingId === webhook.id}
          >
            {testingId === webhook.id ? 'Sending…' : 'Send test event'}
          </Button>
        </li>
      ))}
    </ul>
  );
}
