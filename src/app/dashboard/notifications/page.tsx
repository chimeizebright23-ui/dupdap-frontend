'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  email: true,
  push: true,
  sms: false,
};

export default function NotificationsPage() {
  const router = useRouter();
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [savedPreferences, setSavedPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  const hasUnsavedChanges =
    preferences.email !== savedPreferences.email ||
    preferences.push !== savedPreferences.push ||
    preferences.sms !== savedPreferences.sms;

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleToggle = (key: keyof NotificationPreferences) => {
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    setSavedPreferences(preferences);
  };

  const handleCancel = () => {
    setPreferences(savedPreferences);
  };

  const handleNavigate = (href: string) => {
    if (hasUnsavedChanges) {
      setPendingNavigation(href);
      setShowUnsavedDialog(true);
      return;
    }
    router.push(href);
  };

  const handleConfirmNavigation = () => {
    setShowUnsavedDialog(false);
    setPreferences(savedPreferences);
    if (pendingNavigation) {
      router.push(pendingNavigation);
    }
    setPendingNavigation(null);
  };

  const handleCancelNavigation = () => {
    setShowUnsavedDialog(false);
    setPendingNavigation(null);
  };

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-6 text-2xl font-semibold">Notification Preferences</h1>

      <div className="space-y-4">
        <label className="flex items-center justify-between">
          <span>Email notifications</span>
          <input
            type="checkbox"
            checked={preferences.email}
            onChange={() => handleToggle('email')}
            aria-label="Email notifications"
          />
        </label>

        <label className="flex items-center justify-between">
          <span>Push notifications</span>
          <input
            type="checkbox"
            checked={preferences.push}
            onChange={() => handleToggle('push')}
            aria-label="Push notifications"
          />
        </label>

        <label className="flex items-center justify-between">
          <span>SMS notifications</span>
          <input
            type="checkbox"
            checked={preferences.sms}
            onChange={() => handleToggle('sms')}
            aria-label="SMS notifications"
          />
        </label>
      </div>

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={!hasUnsavedChanges}
          className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          Save
        </button>
        <button
          type="button"
          onClick={handleCancel}
          disabled={!hasUnsavedChanges}
          className="rounded border px-4 py-2 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => handleNavigate('/dashboard')}
          className="rounded border px-4 py-2"
        >
          Back to Dashboard
        </button>
      </div>

      {showUnsavedDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-changes-title"
          className="fixed inset-0 flex items-center justify-center bg-black/50"
        >
          <div className="w-full max-w-sm rounded bg-white p-6 shadow-lg">
            <h2 id="unsaved-changes-title" className="mb-2 text-lg font-semibold">
              Unsaved changes
            </h2>
            <p className="mb-4 text-sm text-gray-600">
              You have unsaved changes. Are you sure you want to leave this page?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCancelNavigation}
                className="rounded border px-4 py-2"
              >
                Stay on page
              </button>
              <button
                type="button"
                onClick={handleConfirmNavigation}
                className="rounded bg-red-600 px-4 py-2 text-white"
              >
                Leave page
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
