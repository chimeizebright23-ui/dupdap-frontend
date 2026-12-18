import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import NotificationsSettingsPage from "./page";

const mockPreferences = {
  emailOnNewComment: true,
  emailOnMention: false,
  emailOnNewFollower: true,
  emailOnPaymentReceived: false,
};

const fetchNotificationPreferences = vi.fn();
const updateNotificationPreferences = vi.fn();

vi.mock("@/lib/api/notifications", () => ({
  fetchNotificationPreferences: (...args: unknown[]) =>
    fetchNotificationPreferences(...args),
  updateNotificationPreferences: (...args: unknown[]) =>
    updateNotificationPreferences(...args),
}));

describe("NotificationsSettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchNotificationPreferences.mockResolvedValue(mockPreferences);
    updateNotificationPreferences.mockResolvedValue(mockPreferences);
  });

  it("shows a loading skeleton while notification preferences are fetching", async () => {
    let resolvePreferences: (value: typeof mockPreferences) => void = () => {};
    fetchNotificationPreferences.mockReturnValue(
      new Promise((resolve) => {
        resolvePreferences = resolve;
      }),
    );

    render(<NotificationsSettingsPage />);

    expect(screen.getByTestId("notifications-loading-skeleton")).toBeInTheDocument();

    resolvePreferences(mockPreferences);

    await waitFor(() => {
      expect(
        screen.queryByTestId("notifications-loading-skeleton"),
      ).not.toBeInTheDocument();
    });
  });

  it("reflects the API response on the toggles immediately after load", async () => {
    render(<NotificationsSettingsPage />);

    const newCommentToggle = await screen.findByRole("switch", {
      name: /new comment/i,
    });
    const mentionToggle = screen.getByRole("switch", { name: /mention/i });
    const newFollowerToggle = screen.getByRole("switch", {
      name: /new follower/i,
    });
    const paymentReceivedToggle = screen.getByRole("switch", {
      name: /payment received/i,
    });

    expect(newCommentToggle).toHaveAttribute("aria-checked", "true");
    expect(mentionToggle).toHaveAttribute("aria-checked", "false");
    expect(newFollowerToggle).toHaveAttribute("aria-checked", "true");
    expect(paymentReceivedToggle).toHaveAttribute("aria-checked", "false");
  });

  it("updates a toggle when the user changes a preference", async () => {
    const user = userEvent.setup();
    render(<NotificationsSettingsPage />);

    const mentionToggle = await screen.findByRole("switch", {
      name: /mention/i,
    });

    expect(mentionToggle).toHaveAttribute("aria-checked", "false");

    await user.click(mentionToggle);

    await waitFor(() => {
      expect(mentionToggle).toHaveAttribute("aria-checked", "true");
    });
    expect(updateNotificationPreferences).toHaveBeenCalledWith(
      expect.objectContaining({ emailOnMention: true }),
    );
  });
});
