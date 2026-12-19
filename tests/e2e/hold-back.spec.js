import { test, expect } from '@playwright/test';
import {
  FIXTURE,
  E2E_API_URL,
  installTestClock,
  resetTestDatabase,
  signInPlayerInBrowser,
  slotButton,
} from './fixtures/booking-fixture.js';

const selection = `/facilities/1/select?date=${FIXTURE.date}`;

test.beforeEach(async ({ page }) => {
  resetTestDatabase();
  await installTestClock(page);
});

async function openHold(page, request) {
  const token = await signInPlayerInBrowser(page, request, FIXTURE.player1);
  await page.goto(selection);
  const slot = slotButton(page, 'Court 1', '18:00');
  await expect(slot).toBeEnabled();
  await slot.click();
  await page.getByRole('button', { name: 'Tiến hành đặt sân' }).click();
  await expect(page).toHaveURL(/\/holds\/\d+$/);
  await expect(page.getByRole('button', { name: 'Xác nhận đặt sân' })).toBeEnabled();
  return { id: page.url().split('/').at(-1), token };
}

async function readHold(request, { id, token }) {
  const response = await request.get(`${E2E_API_URL}/holds/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.status()).toBe(200);
  return response.json();
}

test('TC-142 / TC-315 browser Back waits for actual release and refreshes slot', async ({ page, request }) => {
  const hold = await openHold(page, request);
  let allowRelease;
  const gate = new Promise((resolve) => { allowRelease = resolve; });
  let requested = false;
  await page.route(`**/holds/${hold.id}/release`, async (route) => {
    requested = true;
    await gate;
    await route.continue();
  });

  try {
    await page.evaluate(() => globalThis.history.back());
    await expect.poll(() => requested).toBe(true);
    await expect(page).toHaveURL(new RegExp(`/holds/${hold.id}$`));
    await expect(page.getByRole('button', { name: 'Xác nhận đặt sân' })).toBeDisabled();
    expect((await readHold(request, hold)).status).toBe('ACTIVE');
  } finally {
    allowRelease();
  }

  await expect(page).toHaveURL(/\/select/);
  expect((await readHold(request, hold)).status).toBe('RELEASED');
  await expect(slotButton(page, 'Court 1', '18:00')).toBeEnabled();
});

test('browser Back stays on hold after failed release and allows retry', async ({ page, request }) => {
  const hold = await openHold(page, request);
  const releaseUrl = `**/holds/${hold.id}/release`;
  let attempts = 0;
  await page.route(releaseUrl, async (route) => {
    attempts += 1;
    await route.abort('failed');
  });

  await page.evaluate(() => globalThis.history.back());
  await expect.poll(() => attempts).toBe(1);
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/holds/${hold.id}$`));
  expect((await readHold(request, hold)).status).toBe('ACTIVE');
  await expect(page.getByRole('button', { name: 'Xác nhận đặt sân' })).toBeEnabled();

  await page.unroute(releaseUrl);
  await page.evaluate(() => globalThis.history.back());
  await expect(page).toHaveURL(/\/select/);
  expect((await readHold(request, hold)).status).toBe('RELEASED');
  await expect(slotButton(page, 'Court 1', '18:00')).toBeEnabled();
});

test('reload restores original expiry; subsequent browser Back releases the same hold', async ({ page, request }) => {
  const hold = await openHold(page, request);
  const before = await readHold(request, hold);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Xác nhận đặt sân' })).toBeEnabled();
  const after = await readHold(request, hold);
  expect(after.status).toBe('ACTIVE');
  expect(after.expiresAt).toBe(before.expiresAt);

  await page.evaluate(() => globalThis.history.back());
  await expect(page).toHaveURL(/\/select/);
  expect((await readHold(request, hold)).status).toBe('RELEASED');
  await expect(slotButton(page, 'Court 1', '18:00')).toBeEnabled();
});

