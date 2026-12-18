import React from 'react';

export interface WebhookDeliveryStats {
  lastStatus: 'success' | 'failure';
  lastDeliveredAt: string | Date;
  successRate7d: number;
}

export interface Webhook {
  id: string;
  url: string;
  events: string[];
  stats?: WebhookDeliveryStats;
}

interface WebhookListProps {
  webhooks: Webhook[];
  onViewHistory?: (webhookId: string) => void;
}

function getSuccessRateColor(rate: number): string {
  if (rate > 95) return 'text-green-600';
  if (rate >= 80) return 'text-yellow-600';
  return 'text-red-600';
}

function formatTimestamp(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

export function WebhookList({ webhooks, onViewHistory }: WebhookListProps) {
  if (!webhooks.length) {
    return (
      <div className="rounded-lg border border-gray-200 p-6 text-center text-sm text-gray-500">
        No webhooks configured yet.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200">
      {webhooks.map((webhook) => {
        const stats = webhook.stats;
        const isSuccess = stats?.lastStatus === 'success';
        return (
          <li key={webhook.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate font-medium text-gray-900">{webhook.url}</p>
              <p className="mt-1 truncate text-xs text-gray-500">
                {webhook.events.join(', ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              {stats ? (
                <>
                  <span
                    className={isSuccess ? 'text-green-600' : 'text-red-600'}
                    aria-label={isSuccess ? 'Last delivery succeeded' : 'Last delivery failed'}
                    title={isSuccess ? 'Last delivery succeeded' : 'Last delivery failed'}
                  >
                    {isSuccess ? '✓' : '✗'}
                  </span>
                  <span className="text-gray-500">
                    {formatTimestamp(stats.lastDeliveredAt)}
                  </span>
                  <span
                    className={`font-medium ${getSuccessRateColor(stats.successRate7d)}`}
                    title="7-day success rate"
                  >
                    {stats.successRate7d.toFixed(1)}%
                  </span>
                </>
              ) : (
                <span className="text-gray-400">No delivery data</span>
              )}

              {onViewHistory && (
                <button
                  type="button"
                  onClick={() => onViewHistory(webhook.id)}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  View history
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default WebhookList;
