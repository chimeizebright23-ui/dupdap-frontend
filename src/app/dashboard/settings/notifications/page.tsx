"use client";

import { useEffect, useState } from "react";

type NotificationPrefs = Record<string, boolean>;

const NOTIFICATION_EVENTS: { key: string; label: string; description: string }[] = [
  {
    key: "payment_received",
    label: "Payment received",
    description: "Notify when a payment is successfully received.",
  },
  {
    key: "payment_failed",
    label: "Payment failed",
    description: "Notify when a payment attempt fails.",
  },
  {
    key: "settlement_completed",
    label: "Settlement completed",
    description: "Notify when a settlement batch completes.",
  },
  {
    key: "webhook_failed",
    label: "Webhook failed",
    description: "Notify when a webhook delivery fails.",
  },
];

export default function NotificationSettingsPage() {
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPrefs() {
      try {
        setLoading(true);
        const res = await fetch("/api/settings/notifications");
        if (!res.ok) {
          throw new Error("Failed to load notification preferences");
        }
        const data = (await res.json()) as NotificationPrefs;
        if (!cancelled) {
          setPrefs(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load notification preferences"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPrefs();
    return () => {
      cancelled = true;
    };
  }, []);

  async function toggleEvent(key: string) {
    if (!prefs) return;
    const nextValue = !prefs[key];
    const previous = prefs;

    setPrefs({ ...prefs, [key]: nextValue });
    setSavingKey(key);

    try {
      const res = await fetch("/api/settings/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: nextValue }),
      });
      if (!res.ok) {
        throw new Error("Failed to update notification preference");
      }
    } catch (err) {
      setPrefs(previous);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update notification preference"
      );
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Notification preferences</h1>
        <p className="text-sm text-muted-foreground">
          Choose which events trigger notifications for your account.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <div className="divide-y rounded-lg border">
        {loading
          ? NOTIFICATION_EVENTS.map((event) => (
              <div
                key={event.key}
                data-testid="notification-pref-skeleton"
                className="flex items-center justify-between gap-4 px-4 py-4"
              >
                <div className="space-y-2">
                  <div className="h-4 w-40 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-64 animate-pulse rounded bg-muted" />
                </div>
                <div className="h-6 w-11 animate-pulse rounded-full bg-muted" />
              </div>
            ))
          : NOTIFICATION_EVENTS.map((event) => {
              const enabled = Boolean(prefs?.[event.key]);
              return (
                <div
                  key={event.key}
                  className="flex items-center justify-between gap-4 px-4 py-4"
                >
                  <div>
                    <label
                      htmlFor={`notif-${event.key}`}
                      className="text-sm font-medium"
                    >
                      {event.label}
                    </label>
                    <p className="text-sm text-muted-foreground">
                      {event.description}
                    </p>
                  </div>
                  <button
                    id={`notif-${event.key}`}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={event.label}
                    disabled={savingKey === event.key}
                    onClick={() => toggleEvent(event.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                      enabled ? "bg-primary" : "bg-muted"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-background shadow transition-transform ${
                        enabled ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
      </div>
    </div>
  );
}
