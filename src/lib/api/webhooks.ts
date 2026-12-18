export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  status: 'success' | 'failed';
  statusCode?: number;
  deliveredAt: string;
  error?: string;
}

export interface WebhookDeliveryStats {
  lastDeliveryStatus: 'success' | 'failed' | null;
  lastDeliveryAt: string | null;
  successRate7d: number | null;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  createdAt: string;
  stats?: WebhookDeliveryStats;
}

export type SuccessRateTier = 'green' | 'yellow' | 'red';

/**
 * Color tier for a 7-day success rate percentage:
 * green > 95%, yellow 80-95%, red < 80%.
 */
export function getSuccessRateTier(rate: number): SuccessRateTier {
  if (rate > 95) return 'green';
  if (rate >= 80) return 'yellow';
  return 'red';
}

export function getSuccessRateColorClass(rate: number): string {
  switch (getSuccessRateTier(rate)) {
    case 'green':
      return 'text-green-600';
    case 'yellow':
      return 'text-yellow-600';
    default:
      return 'text-red-600';
  }
}

export function formatLastDeliveryStatus(
  status: WebhookDeliveryStats['lastDeliveryStatus']
): string {
  if (status === 'success') return '✓';
  if (status === 'failed') return '✗';
  return '—';
}

export function formatLastDeliveryTimestamp(timestamp: string | null): string {
  if (!timestamp) return 'Never';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString();
}

export function formatSuccessRate(rate: number | null): string {
  if (rate === null || Number.isNaN(rate)) return '—';
  return `${rate.toFixed(1)}%`;
}

export function getWebhookDeliveryHistoryUrl(webhookId: string): string {
  return `/dashboard/settings/webhooks/${webhookId}/deliveries`;
}

export async function fetchWebhooks(): Promise<WebhookEndpoint[]> {
  const res = await fetch('/api/webhooks');
  if (!res.ok) {
    throw new Error('Failed to fetch webhooks');
  }
  return res.json();
}

export async function fetchWebhookDeliveries(
  webhookId: string
): Promise<WebhookDelivery[]> {
  const res = await fetch(`/api/webhooks/${webhookId}/deliveries`);
  if (!res.ok) {
    throw new Error('Failed to fetch webhook deliveries');
  }
  return res.json();
}

export async function sendTestWebhookEvent(webhookId: string): Promise<void> {
  const res = await fetch('/webhooks/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ webhookId }),
  });
  if (!res.ok) {
    let message = 'Failed to send test event';
    try {
      const data = await res.json();
      if (data && typeof data.error === 'string') {
        message = data.error;
      }
    } catch {
      // ignore parse errors and use default message
    }
    throw new Error(message);
  }
}
