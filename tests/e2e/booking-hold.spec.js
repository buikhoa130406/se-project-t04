import { expect, test } from '@playwright/test';
import {
  createHoldViaApi,
  FIXTURE,
  installTestClock,
  obtainPlayerToken,
  resetTestDatabase,
  signInPlayerInBrowser,
  slotButton,
  vnSlotToIsoUtc,
} from './fixtures/booking-fixture.js';

/**
 * Automated System Tests — UC-05: Select Courts & Hold (PA5-09 / #71)
 * Owner: @nmt1206
 * Scenarios:
 *   1. TC-301 (UC-05 valid multi-court hold: C1 18:00–19:00 + C2 19:00–20:30 -> 520,000 VND)
 *   2. TC-311 (UC-05 stale selection / slot taken by another player -> All-or-Nothing rejection)
 *
 * Preconditions:
 *   - Integrated API (#65 + #66 + #67) running against the SAME test DB as TEST_DATABASE_URL,
 *     with TEST_NOW aligned to FIXTURE.simulatedNow (so re-runs near/after 2026-12-20 do not hit
 *     the 60-minute cutoff)
 *   - Integrated Web (#68) running at E2E_BASE_URL with /api/v1 proxying to E2E_API_URL
 */

test.describe('UC-05 — Court Selection & Hold (TC-301, TC-311)', () => {
  test.beforeEach(() => {
    resetTestDatabase();
  });

  test('TC-301 (UC-05): signed-in player holds a valid multi-court selection and blocks those slots for another player', async ({
    browser,
    page,
    request,
  }) => {
    await installTestClock(page);
    await signInPlayerInBrowser(page, request, FIXTURE.player1);

    const response = await page.goto(
      `/facilities/${FIXTURE.facilityId}/select?date=${FIXTURE.date}`
    );
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole('heading', { name: /Chọn sân và khung giờ/i })).toBeVisible();

    // Select C1 18:00, 18:30 (100k + 120k) and C2 19:00, 19:30, 20:00 (3 x 100k) = 520,000 VND
    await slotButton(page, FIXTURE.court1.name, '18:00').click();
    await slotButton(page, FIXTURE.court1.name, '18:30').click();
    await slotButton(page, FIXTURE.court2.name, '19:00').click();
    await slotButton(page, FIXTURE.court2.name, '19:30').click();
    await slotButton(page, FIXTURE.court2.name, '20:00').click();

    // Verify selection summary before Proceed (no hold created yet)
    const summaryBar = page.getByRole('region', { name: 'Tóm tắt lựa chọn' });
    await expect(summaryBar).toContainText('5 khung giờ');
    await expect(summaryBar).toContainText('2 sân');
    await expect(summaryBar).toContainText(FIXTURE.expectedMultiCourtTotalVnd);

    // Proceed to booking -> creates 5-minute hold and navigates to UI-07
    await page.getByRole('button', { name: 'Tiến hành đặt sân' }).click();

    await expect(page).toHaveURL(/\/holds\/\d+$/);
    await expect(page.getByRole('heading', { name: /Giữ chỗ tạm thời và xác nhận/i })).toBeVisible();
    await expect(page.getByTestId('hold-countdown')).toBeVisible();
    await expect(page.locator('table.cc-table')).toContainText(FIXTURE.court1.name);
    await expect(page.locator('table.cc-table')).toContainText(FIXTURE.court2.name);
    await expect(page.locator('table.cc-table tfoot')).toContainText(
      FIXTURE.expectedMultiCourtTotalVnd
    );
    await expect(page.getByRole('button', { name: 'Xác nhận đặt sân' })).toBeEnabled();

    // Second player reloads UI-06 and sees all 5 slots as HELD and disabled (AC-16)
    const p2Context = await browser.newContext();
    const p2Page = await p2Context.newPage();
    try {
      await installTestClock(p2Page);
      await signInPlayerInBrowser(p2Page, request, FIXTURE.player2);
      const p2Res = await p2Page.goto(
        `/facilities/${FIXTURE.facilityId}/select?date=${FIXTURE.date}`
      );
      expect(p2Res?.ok()).toBe(true);

      for (const [courtName, timeVn] of [
        [FIXTURE.court1.name, '18:00'],
        [FIXTURE.court1.name, '18:30'],
        [FIXTURE.court2.name, '19:00'],
        [FIXTURE.court2.name, '19:30'],
        [FIXTURE.court2.name, '20:00'],
      ]) {
        const btn = slotButton(p2Page, courtName, timeVn);
        await expect(btn).toHaveAttribute('data-status', 'HELD');
        await expect(btn).toBeDisabled();
      }
    } finally {
      await p2Context.close();
    }
  });

  test('TC-311 (UC-05): Proceed rejects entire stale selection when one slot is held by another player (All-or-Nothing)', async ({
    page,
    request,
  }) => {
    await installTestClock(page);
    await signInPlayerInBrowser(page, request, FIXTURE.player1);
    const p2Token = await obtainPlayerToken(request, FIXTURE.player2);

    const response = await page.goto(
      `/facilities/${FIXTURE.facilityId}/select?date=${FIXTURE.date}`
    );
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole('heading', { name: /Chọn sân và khung giờ/i })).toBeVisible();

    // P1 selects 3 consecutive slots on C1 while all 3 still look AVAILABLE
    await slotButton(page, FIXTURE.court1.name, '18:00').click();
    await slotButton(page, FIXTURE.court1.name, '18:30').click();
    await slotButton(page, FIXTURE.court1.name, '19:00').click();

    // Before P1 proceeds, P2 acquires C1 18:30–19:00+07 derived from FIXTURE.date via API
    await createHoldViaApi(request, {
      token: p2Token,
      facilityId: FIXTURE.facilityId,
      selections: [
        {
          courtId: FIXTURE.court1.id,
          slotStartTimes: [vnSlotToIsoUtc(FIXTURE.date, '18:30')],
        },
      ],
    });

    // P1 clicks Proceed -> 409 SLOT_CONFLICT, All-or-Nothing rollback, grid refreshes
    await page.getByRole('button', { name: 'Tiến hành đặt sân' }).click();

    await expect(page).toHaveURL(new RegExp(`/facilities/${FIXTURE.facilityId}/select`));
    await expect(page.getByTestId('selection-error')).toBeVisible();

    // Selection bar cleared (no partial hold)
    await expect(page.getByRole('region', { name: 'Tóm tắt lựa chọn' })).toHaveCount(0);

    // Refreshed grid: 18:30 is HELD, while 18:00 and 19:00 remain AVAILABLE (AC-17, AC-37)
    await expect(slotButton(page, FIXTURE.court1.name, '18:30')).toHaveAttribute(
      'data-status',
      'HELD'
    );
    await expect(slotButton(page, FIXTURE.court1.name, '18:30')).toBeDisabled();
    await expect(slotButton(page, FIXTURE.court1.name, '18:00')).toHaveAttribute(
      'data-status',
      'AVAILABLE'
    );
    await expect(slotButton(page, FIXTURE.court1.name, '19:00')).toHaveAttribute(
      'data-status',
      'AVAILABLE'
    );
  });
});
