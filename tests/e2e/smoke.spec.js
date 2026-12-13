import { expect, test } from '@playwright/test';
import { E2E_API_URL, FIXTURE } from './fixtures/booking-fixture.js';

/**
 * Browser Smoke Tests (PA5-09 / #71)
 * Verifies the React web shell renders cleanly with zero uncaught page errors
 * and that the key discovery/selection routes load.
 */

test.describe('App Shell & Booking Route Smoke (PA5-09)', () => {
  test('SMOKE-01: Home page (UI-01) loads cleanly without runtime errors', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const response = await page.goto('/');
    expect(response?.ok()).toBe(true);
    await expect(page.locator('h1')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('SMOKE-02: Facility search (UI-02) and court selection route (UI-06) render cleanly', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/facilities');
    await expect(page.locator('h1')).toBeVisible();

    await page.goto(`/facilities/${FIXTURE.facilityId}/select?date=${FIXTURE.date}`);
    await expect(page.locator('h1')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('SMOKE-03: API health endpoint responds when backend is running', async ({ request }) => {
    test.skip(!process.env.E2E_CHECK_API, 'Set E2E_CHECK_API=1 when running against live API server');
    const res = await request.get(`${E2E_API_URL}/health`);
    expect(res.ok()).toBe(true);
  });
});
