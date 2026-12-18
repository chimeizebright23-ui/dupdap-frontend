export type WebhookDeliveryStatus = "success" | "failed";

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  status: WebhookDeliveryStatus;
  statusCode?: number;
  deliveredAt: string;
  durationMs?: number;
  error?: string;
}

export interface WebhookDeliveryStats {
  lastDeliveryStatus: WebhookDeliveryStatus | null;
  lastDeliveryAt: string | null;
  successRate7d: number | null;
}

export interface Webhook {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  createdAt: string;
  stats?: WebhookDeliveryStats;
}
