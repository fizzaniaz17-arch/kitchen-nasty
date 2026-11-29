import { test, expect } from '@playwright/test';

const ADMIN = process.env.STUDENT3_ADMIN_URL || 'http://localhost:5173';

const staff = {
  id: 'test-staff',
  email: 'staff@example.com',
  name: 'Test Staff',
  role: 'STAFF',
};

test('staff can filter reservations by status and date', async ({ page }) => {
  const listRequests: string[] = [];
  const mutationRequests: string[] = [];

  await page.addInitScript(() => localStorage.setItem('token', 'test-token'));
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: { success: true, data: { user: staff } } }),
  );
  await page.route('**/api/reservations**', (route) => {
    if (route.request().method() !== 'GET') {
      mutationRequests.push(route.request().method());
      return route.fallback();
    }
    listRequests.push(route.request().url());
    return route.fulfill({
      json: {
        success: true,
        data: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      },
    });
  });

  await page.goto(`${ADMIN}/reservations`);
  await expect(page.getByRole('heading', { name: 'Reservations' })).toBeVisible();

  const statusRequest = page.waitForResponse((response) =>
    response.url().includes('/api/reservations?') &&
    new URL(response.url()).searchParams.get('status') === 'CANCELLED',
  );
  await page.getByLabel('Filter by status').selectOption('CANCELLED');
  await statusRequest;
  await expect(page.getByText('No reservations found.', { exact: true })).toBeVisible();

  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const dateRequest = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === '/api/reservations' &&
      url.searchParams.get('status') === 'CANCELLED' &&
      url.searchParams.get('date') === date;
  });
  await page.getByLabel('Filter by date').fill(date);
  await dateRequest;
  await expect(page.getByText('No reservations found.', { exact: true })).toBeVisible();

  expect(
    listRequests.some((requestUrl) =>
      new URL(requestUrl).searchParams.get('status') === 'CANCELLED',
    ),
  ).toBeTruthy();
  expect(
    listRequests.some((requestUrl) => {
      const params = new URL(requestUrl).searchParams;
      return params.get('status') === 'CANCELLED' && params.get('date') === date;
    }),
  ).toBeTruthy();
  expect(mutationRequests).toEqual([]);
});

test('staff confirms a pending reservation and sees the updated status', async ({ page }) => {
  let storedStatus = 'PENDING';
  let patchBody: { status?: string } | undefined;
  const reservation = {
    id: 'usability-staff-reservation',
    date: new Date(Date.now() + 7 * 86400000).toISOString(),
    time: '18:00',
    partySize: 2,
    status: 'PENDING',
    comment: 'Synthetic staff workflow',
    customer: { id: 'usability-customer', name: 'Usability Test Guest', email: 'guest@example.test', phone: null },
    location: { id: 'usability-location', name: 'Usability Location' },
    table: null,
  };
  const staff = { id: 'usability-staff', email: 'staff@example.test', name: 'Usability Staff', role: 'STAFF' };

  await page.addInitScript(() => localStorage.setItem('token', 'usability-staff-token'));
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: { success: true, data: { user: staff } } }),
  );
  await page.route('**/api/orders**', (route) =>
    route.fulfill({ json: { success: true, data: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 0 } } }),
  );
  await page.route('**/api/reservations**', async (route) => {
    if (route.request().method() === 'PATCH') {
      patchBody = route.request().postDataJSON() as { status?: string };
      storedStatus = patchBody.status || storedStatus;
      return route.fulfill({ json: { success: true, data: { ...reservation, status: storedStatus } } });
    }
    if (route.request().method() === 'GET') {
      return route.fulfill({
        json: {
          success: true,
          data: [{ ...reservation, status: storedStatus }],
          pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
        },
      });
    }
    return route.fallback();
  });

  await page.goto(`${ADMIN}/reservations`);
  await expect(page.getByRole('heading', { name: 'Reservations', exact: true })).toBeVisible();
  const row = page.getByRole('row', { name: /Usability Test Guest/ });
  await expect(row.getByText('PENDING', { exact: true })).toBeVisible();
  const update = page.waitForResponse((response) =>
    response.url().endsWith('/api/reservations/usability-staff-reservation') && response.request().method() === 'PATCH',
  );
  await row.getByRole('button', { name: 'Confirm reservation for Usability Test Guest' }).click();
  const response = await update;
  expect(response.ok()).toBeTruthy();
  await expect(row.getByText('CONFIRMED', { exact: true })).toBeVisible();
  expect(patchBody).toEqual({ status: 'CONFIRMED' });
  expect(storedStatus).toBe('CONFIRMED');
  await page.screenshot({ path: 'reports/student-3/screenshots/staff-usability-reservation-confirmed.png', fullPage: true });
  // The intercepted browser API is a mock: this is UI-state evidence, not a database write.
});
