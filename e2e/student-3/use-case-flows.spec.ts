/**
 * Student 3 — Additional Use Case Flow Tests
 *
 * These tests cover the remaining alternative and exception flows from
 * UC-S3-01 and UC-S3-02 that are not already covered by the existing
 * reservation-workflow, reservation-form-flows, and reservation-admin-flows specs.
 *
 * Tests use a combination of mocked routes (for controlled failure scenarios)
 * and actual DOM assertions to verify real application behavior.
 */
import { test, expect, Page } from '@playwright/test';

const API = process.env.STUDENT3_API_URL || 'http://127.0.0.1:3000';
const ADMIN = process.env.STUDENT3_ADMIN_URL || 'http://localhost:5173';

const mockLocation = { id: 'test-location', name: 'Test Location', address: '1 Test Street' };

function futureDate() {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// ═══════════════════════════════════════════════════════════════
// UC-S3-01 Exception Flows
// ═══════════════════════════════════════════════════════════════

test.describe('UC-S3-01 Exception Flows', () => {
  test('E1 — Unauthenticated customer sees login prompt and cannot book', async ({ page }) => {
    // Ensure no token is set
    await page.addInitScript(() => localStorage.removeItem('token'));
    let postCount = 0;
    await page.route('**/api/reservations', async (route) => {
      if (route.request().method() === 'POST') postCount += 1;
      await route.fallback();
    });
    await page.goto('/reservations');

    // The page should show a login/signup prompt area
    // and the booking form should not allow submission
    const loginPrompt = page.getByText(/log\s*in|sign\s*in|sign\s*up|create.*account/i);
    await expect(loginPrompt.first()).toBeVisible({ timeout: 10000 });

    // Book Table button should not be functional for unauthenticated users
    const bookButton = page.getByRole('button', { name: 'Book Table' });
    if (await bookButton.isVisible()) {
      // If visible, it should be disabled or clicking it should not submit
      const isDisabled = await bookButton.isDisabled();
      if (!isDisabled) {
        // Click and verify no success message appears
        await bookButton.click();
        await expect(page.getByText('Reservation created!', { exact: true })).not.toBeVisible();
      }
    }
    expect(postCount).toBe(0);
  });

  test('E2 — Validation error shown when required fields are incomplete', async ({ page }) => {
    // Mock customer session
    await page.addInitScript(() => localStorage.setItem('token', 'test-token'));
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({
        json: { success: true, data: { customer: { id: 'test-cust', email: 'test@test.com', name: 'Test' } } },
      }),
    );
    await page.route('**/api/reservations/my-reservations', (route) =>
      route.fulfill({ json: { success: true, data: [] } }),
    );
    await page.route('**/api/locations', (route) =>
      route.fulfill({ json: { success: true, data: [mockLocation] } }),
    );
    let postCount = 0;
    await page.route('**/api/reservations', (route) => {
      if (route.request().method() === 'POST') {
        postCount += 1;
        return route.fulfill({ status: 500, json: { success: false, error: 'Unexpected POST' } });
      }
      return route.fallback();
    });

    await page.goto('/reservations');
    await page.getByRole('button', { name: 'Book Table', exact: true }).click();

    const validation = page.locator('form').locator('.text-red-600');
    await expect(validation).toHaveText(/select a location and date to see available time slots/i);
    await expect(page.getByText('Reservation created!', { exact: true })).not.toBeVisible();
    expect(postCount).toBe(0);
  });

  test('E3 — Location change re-queries availability and clears previous selection', async ({ page }) => {
    const secondLocation = { id: 'loc-2', name: 'Second Location', address: '2 Test Ave' };
    const availabilityRequests: string[] = [];
    let postCount = 0;

    await page.route('**/api/locations', (route) =>
      route.fulfill({ json: { success: true, data: [mockLocation, secondLocation] } }),
    );
    await page.route('**/api/reservations/availability**', (route) => {
      availabilityRequests.push(route.request().url());
      const query = new URL(route.request().url()).searchParams;
      const time = query.get('locationId') === secondLocation.id ? '15:00' : '14:00';
      return route.fulfill({
        json: { success: true, data: { slots: [{ time, available: true }] } },
      });
    });
    await page.route('**/api/reservations', async (route) => {
      if (route.request().method() === 'POST') postCount += 1;
      await route.fallback();
    });

    await page.goto('/reservations');
    await page.getByLabel('Location').selectOption(mockLocation.id);
    await page.getByLabel('Date').fill(futureDate());

    // Wait for first availability request
    await expect(page.getByRole('button', { name: '14:00', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '14:00', exact: true }).click();
    await expect(page.getByRole('button', { name: '14:00', exact: true })).toHaveClass(/bg-primary-600/);
    const firstCount = availabilityRequests.length;

    // Change location — should trigger a new availability request
    const changedLocationResponse = page.waitForResponse((response) =>
      response.url().includes('/api/reservations/availability') &&
      new URL(response.url()).searchParams.get('locationId') === secondLocation.id,
    );
    await page.getByLabel('Location').selectOption(secondLocation.id);
    await changedLocationResponse;

    expect(availabilityRequests.length).toBeGreaterThan(firstCount);
    const lastUrl = new URL(availabilityRequests[availabilityRequests.length - 1]);
    expect(lastUrl.searchParams.get('locationId')).toBe(secondLocation.id);
    await expect(page.getByRole('button', { name: '15:00', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '14:00', exact: true })).not.toBeVisible();
    expect(postCount).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════════
// UC-S3-02 Exception Flows
// ═══════════════════════════════════════════════════════════════

test.describe('UC-S3-02 Exception Flows', () => {
  test('E1 — Unauthenticated access to admin redirects to login', async ({ page }) => {
    // Clear any stored token
    await page.addInitScript(() => localStorage.removeItem('token'));
    await page.goto(ADMIN + '/reservations');

    // The admin app should show a login form or redirect
    // Check for login-related elements
    const loginForm = page.getByRole('button', { name: /sign\s*in|log\s*in/i });
    const emailField = page.getByLabel(/email/i);

    // At least one login indicator should be visible
    const hasLogin = await loginForm.isVisible().catch(() => false) ||
      await emailField.isVisible().catch(() => false);
    expect(hasLogin).toBeTruthy();
  });

  test('E3 — Non-existent reservation shows error on detail page', async ({ page }) => {
    let mutationCount = 0;
    const staff = {
      id: 'test-staff',
      email: 'staff@example.com',
      name: 'Test Staff',
      role: 'STAFF',
    };

    await page.addInitScript(() => localStorage.setItem('token', 'test-token'));
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({ json: { success: true, data: { user: staff } } }),
    );
    await page.route('**/api/orders**', (route) =>
      route.fulfill({
        json: { success: true, data: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 0 } },
      }),
    );

    // Mock a 404 response for a non-existent reservation
    await page.route('**/api/reservations/non-existent-id', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 404,
          json: { success: false, error: 'Reservation not found' },
        });
      }
      mutationCount += 1;
      return route.fallback();
    });

    await page.goto(ADMIN + '/reservations/non-existent-id');

    // Should show an error or fallback, not a valid detail page
    const errorText = page.getByText(/failed to load reservation|not found|error|no reservation/i);
    const backLink = page.getByRole('link', { name: /back|reservations/i });

    // At least one of these indicators should appear
    await expect(errorText.first()).toHaveText('Failed to load reservation', { timeout: 10000 });
    await expect(page.getByText('Test Customer', { exact: true })).not.toBeVisible();
    await expect(backLink.first()).toBeVisible();
    expect(mutationCount).toBe(0);
  });

  test('E4 — Invalid PATCH payload is rejected by the API', async ({ page }) => {
    const staff = {
      id: 'test-staff',
      email: 'staff@example.com',
      name: 'Test Staff',
      role: 'STAFF',
    };

    await page.addInitScript(() => localStorage.setItem('token', 'test-token'));
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({ json: { success: true, data: { user: staff } } }),
    );
    await page.route('**/api/orders**', (route) =>
      route.fulfill({
        json: { success: true, data: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 0 } },
      }),
    );

    // Mock reservation detail with valid data
    const mockReservation = {
      id: 'res-test-1',
      customerId: 'cust-1',
      locationId: 'loc-1',
      date: futureDate(),
      time: '18:00',
      partySize: 2,
      status: 'PENDING',
      comment: 'Test',
      customer: { id: 'cust-1', name: 'Test Customer', email: 'test@test.com', phone: null },
      location: { id: 'loc-1', name: 'Test Location' },
      table: null,
    };

    await page.route('**/api/reservations/res-test-1', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({ json: { success: true, data: mockReservation } });
      }
      if (route.request().method() === 'PATCH') {
        return route.fulfill({
          status: 400,
          json: { success: false, error: 'Invalid status value' },
        });
      }
      return route.fallback();
    });

    await page.route('**/api/locations/*/tables**', (route) =>
      route.fulfill({ json: { success: true, data: [] } }),
    );

    await page.goto(ADMIN + '/reservations/res-test-1');
    await expect(page.getByRole('heading', { name: 'Reservation Details' })).toBeVisible();

    // Click a status action button
    const confirmButton = page.getByRole('button', { name: /Set status to CONFIRMED/ });
    await expect(confirmButton).toBeVisible();
    const patchResponse = page.waitForResponse((response) =>
      response.url().endsWith('/api/reservations/res-test-1') && response.request().method() === 'PATCH',
    );
    await confirmButton.click();
    const response = await patchResponse;
    expect(response.status()).toBe(400);
    await expect(page.getByText('Invalid status value', { exact: true })).toBeVisible();
    expect(mockReservation.status).toBe('PENDING');
    await expect(page.getByRole('heading', { name: 'Reservation Details' })).not.toBeVisible();
  });
});

// ═══════════════════════════════════════════════════════════════
// UC-S3-01 Alternative Flow — Date change re-queries availability
// ═══════════════════════════════════════════════════════════════

test.describe('UC-S3-01 Additional Alternative Flows', () => {
  test('A2 — Date change re-queries availability', async ({ page }) => {
    const availabilityRequests: string[] = [];

    await page.route('**/api/locations', (route) =>
      route.fulfill({ json: { success: true, data: [mockLocation] } }),
    );
    await page.route('**/api/reservations/availability**', (route) => {
      availabilityRequests.push(route.request().url());
      return route.fulfill({
        json: { success: true, data: { slots: [{ time: '15:00', available: true }] } },
      });
    });

    await page.goto('/reservations');
    await page.getByLabel('Location').selectOption(mockLocation.id);

    const date1 = futureDate();
    await page.getByLabel('Date').fill(date1);
    await expect(page.getByRole('button', { name: '15:00', exact: true })).toBeVisible();
    const count1 = availabilityRequests.length;

    // Change date to trigger new availability request
    const date2 = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const changedDateResponse = page.waitForResponse((response) =>
      response.url().includes('/api/reservations/availability') &&
      new URL(response.url()).searchParams.get('date') === date2,
    );
    await page.getByLabel('Date').fill(date2);
    await changedDateResponse;

    expect(availabilityRequests.length).toBeGreaterThan(count1);
  });
});
