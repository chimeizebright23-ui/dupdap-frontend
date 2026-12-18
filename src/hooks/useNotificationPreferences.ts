import { useCallback, useEffect, useState } from 'react';

export type NotificationPreference = {
  event: string;
  enabled: boolean;
};

export type NotificationPreferencesState = {
  preferences: NotificationPreference[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
};

const NOTIFICATION_PREFERENCES_ENDPOINT = '/api/notifications/preferences';

async function fetchNotificationPreferences(
  signal?: AbortSignal,
): Promise<NotificationPreference[]> {
  const response = await fetch(NOTIFICATION_PREFERENCES_ENDPOINT, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Failed to load notification preferences (${response.status})`,
    );
  }

  const data = (await response.json()) as
    | NotificationPreference[]
    | { preferences?: NotificationPreference[] };

  const preferences = Array.isArray(data) ? data : data?.preferences;

  if (!Array.isArray(preferences)) {
    throw new Error('Invalid notification preferences response');
  }

  return preferences.map((preference) => ({
    event: preference.event,
    enabled: Boolean(preference.enabled),
  }));
}

/**
 * Loads the user's notification preferences from the backend.
 *
 * Exposes `isLoading` so the settings page can render a loading skeleton
 * instead of showing toggles in a default position before the real state
 * arrives, and `preferences` so toggles reflect the actual backend state
 * immediately after the fetch resolves.
 */
export function useNotificationPreferences(): NotificationPreferencesState {
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchNotificationPreferences(signal);
      if (signal?.aborted) {
        return;
      }
      setPreferences(result);
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const refetch = useCallback(async () => {
    await load();
  }, [load]);

  return { preferences, isLoading, error, refetch };
}

export default useNotificationPreferences;
