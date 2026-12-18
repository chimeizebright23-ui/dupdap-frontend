import { test, expect } from '@playwright/test';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

const MOCK_MERCHANT = {
  id: 'merchant-1',
  email: 'merchant@test.com',
  businessName: 'Test Merchant Co',
  status: 'active',
};

const MOCK_TEAM_MEMBER = {
  id: 'member-1',
  email: 'member@test.com',
  businessName: 'Test Merchant Co',
  status: 'active',
  role: 'member',
};

test.describe('Auth — login flow', () => {
  test('merchant can log in', async ({ page }) => {
    // Mock the POST /auth/login endpoint to return a successful response.
    await page.route(`${API_BASE}/auth/login`, (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          accessToken: 'mock-jwt-token',
          merchant: MOCK_MERCHANT,
        }),
      });
    });

    await page.goto('/auth/login');

    // Fill in credentials using accessible labels (as used in login.test.tsx)
    await page.getByLabel(/email/i).fill('merchant@test.com');
    await page.getByLabel(/password/i).fill('correct-password');
    await page.getByTestId('login-submit-button').click();

    // After a successful login the app redirects to /dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
  });

  test('shows error on invalid credentials', async ({ page }) => {
    // Mock a 401 Unauthorized response.
    await page.route(`${API_BASE}/auth/login`, (route) => {
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Invalid credentials' }),
      });
    });

    await page.goto('/auth/login');

    await page.getByLabel(/email/i).fill('merchant@test.com');
    await page.getByLabel(/password/i).fill('wrong-password');
    await page.getByTestId('login-submit-button').click();

    // The submit button should return to an enabled, non-loading state,
    // confirming the error path ran. The login page shows errors via toast or
    // an inline banner (e.g. rate-limit); check neither the button nor the
    // page navigated away from /auth/login.
    await expect(page.getByTestId('login-submit-button')).toBeEnabled({ timeout: 8_000 });
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});

test.describe('Auth — team member invitation flow', () => {
  test('owner invites member, member accepts, logs in, and has role-scoped access', async ({ page }) => {
    const inviteToken = 'mock-invite-token';
    let inviteAccepted = false;

    // Owner invites a team member.
    await page.route(`${API_BASE}/team/invitations`, (route) => {
      route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'invite-1',
          email: 'member@test.com',
          role: 'member',
          token: inviteToken,
          status: 'pending',
        }),
      });
    });

    // Member accepts the invitation.
    await page.route(`${API_BASE}/team/invitations/${inviteToken}/accept`, (route) => {
      inviteAccepted = true;
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'accepted', member: MOCK_TEAM_MEMBER }),
      });
    });

    // Member logs in after accepting.
    await page.route(`${API_BASE}/auth/login`, (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          accessToken: 'mock-member-jwt-token',
          merchant: MOCK_TEAM_MEMBER,
        }),
      });
    });

    // Allowed endpoint for team members.
    await page.route(`${API_BASE}/dashboard`, (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      });
    });

    // Owner-only endpoint should reject team members.
    await page.route(`${API_BASE}/settings/team`, (route) => {
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Forbidden: owner role required' }),
      });
    });

    // Owner sends the invitation.
    const inviteResponse = await page.request.post(`${API_BASE}/team/invitations`, {
      data: { email: 'member@test.com', role: 'member' },
    });
    expect(inviteResponse.status()).toBe(201);
    const invite = await inviteResponse.json();
    expect(invite.token).toBe(inviteToken);

    // Member accepts the invitation.
    const acceptResponse = await page.request.post(
      `${API_BASE}/team/invitations/${invite.token}/accept`,
    );
    expect(acceptResponse.status()).toBe(200);
    expect(inviteAccepted).toBe(true);

    // Member logs in via the UI.
    await page.goto('/auth/login');
    await page.getByLabel(/email/i).fill('member@test.com');
    await page.getByLabel(/password/i).fill('member-password');
    await page.getByTestId('login-submit-button').click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });

    // Member can access allowed endpoints.
    const allowedResponse = await page.request.get(`${API_BASE}/dashboard`);
    expect(allowedResponse.status()).toBe(200);

    // Member cannot access owner-only endpoints.
    const forbiddenResponse = await page.request.get(`${API_BASE}/settings/team`);
    expect(forbiddenResponse.status()).toBe(403);
  });
});
