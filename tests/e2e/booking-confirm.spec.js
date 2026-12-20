import { expect, test } from '@playwright/test';
import {
  confirmHoldViaApi,
  createHoldViaApi,
  expireHoldSafelyInDb,
  FIXTURE,
  installTestClock,
  listMyBookingsViaApi,
  resetTestDatabase,
  signInPlayerInBrowser,
  slotButton,
  vnSlotToIsoUtc,
} from './fixtures/booking-fixture.js';

/**
 * Automated System Tests — UC-06: Confirm Booking & Hold Expiry (PA5-09 / #71)
 * Owner: @Lysivi2005
 * Scenarios:
 *   1. TC-301 (UC-06 valid confirm): active multi-court hold confirmed before expiry -> UI-08 Booking Confirmed,
 *      slots become BOOKED for another player (AC-19, BR-06, TC-125, TC-170)
 *   2. TC-313 (UC-06 hold expiry): expired hold disables Confirm, rejects late confirm API (409, no booking),
 *      releases hold and restores slot to AVAILABLE for reselection (TC-127, TC-137, TC-141, AC-20, AC-35)
 *
 * Preconditions:
 *   - Integrated API (#65 + #66 + #67) running against the SAME test DB as TEST_DATABASE_URL,
 *     with TEST_NOW aligned to FIXTURE.simulatedNow
 *   - Integrated Web (#68) running at E2E_BASE_URL with /api/v1 proxying to E2E_API_URL
 */

test.describe('UC-06 — Hold Confirmation & Expiry (TC-301, TC-313)', () => {
  test.beforeEach(() => {
    resetTestDatabase();
  });

  test('TC-301 (UC-06): signed-in player confirms a valid owned hold before expiry and locks all slots as BOOKED', async ({
    browser,
    page,
    request,
  }) => {
    await installTestClock(page);
    const p1Token = await signInPlayerInBrowser(page, request, FIXTURE.player1);

    // Stage active multi-court hold via API: C1 18:00, 18:30 (100k + 120k) + C2 19:00, 19:30, 20:00 (3 x 100k) = 520,000 VND
    const hold = await createHoldViaApi(request, {
      token: p1Token,
      facilityId: FIXTURE.facilityId,
      selections: [
        {
          courtId: FIXTURE.court1.id,
          slotStartTimes: [
            vnSlotToIsoUtc(FIXTURE.date, '18:00'),
            vnSlotToIsoUtc(FIXTURE.date, '18:30'),
          ],
        },
        {
          courtId: FIXTURE.court2.id,
          slotStartTimes: [
            vnSlotToIsoUtc(FIXTURE.date, '19:00'),
            vnSlotToIsoUtc(FIXTURE.date, '19:30'),
            vnSlotToIsoUtc(FIXTURE.date, '20:00'),
          ],
        },
      ],
    });
    expect(hold.holdId).toBeTruthy();

    // Open UI-07 Hold & Confirm page
    const response = await page.goto(`/holds/${hold.holdId}`);
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole('heading', { name: /Giữ chỗ tạm thời và xác nhận/i })).toBeVisible();
    await expect(page.getByTestId('hold-countdown')).toBeVisible();
    await expect(page.locator('table.cc-table')).toContainText(FIXTURE.court1.name);
    await expect(page.locator('table.cc-table')).toContainText(FIXTURE.court2.name);
    await expect(page.locator('table.cc-table tfoot')).toContainText(
      FIXTURE.expectedMultiCourtTotalVnd
    );

    const confirmBtn = page.getByRole('button', { name: 'Xác nhận đặt sân' });
    await expect(confirmBtn).toBeEnabled();

    // Confirm booking -> transitions to UI-08 Booking Confirmed
    await confirmBtn.click();

    await expect(page).toHaveURL(/\/bookings\/\d+\/confirmed$/);
    await expect(page.getByRole('heading', { name: /Đặt sân thành công/i })).toBeVisible();
    const bookingIdLocator = page.getByTestId('booking-id');
    await expect(bookingIdLocator).toHaveText(/^#\d+$/);
    const createdBookingId = (await bookingIdLocator.textContent()).replace(/^#/, '').trim();
    await expect(page.locator('.cc-summary')).toContainText(FIXTURE.expectedMultiCourtTotalVnd);
    await expect(page.locator('.cc-info-list')).toContainText(FIXTURE.court1.name);
    await expect(page.locator('.cc-info-list')).toContainText(FIXTURE.court2.name);
    await expect(page.getByText(/Thanh toán được xác nhận thủ công tại cơ sở/i)).toBeVisible();

    // Verify exact created booking persisted for Player 1 via API (match bookingId or holdId, not seeded bookings)
    const myBookings = await listMyBookingsViaApi(request, { token: p1Token });
    const bookingList = Array.isArray(myBookings) ? myBookings : (myBookings.items ?? []);
    const confirmed = bookingList.find(
      (b) =>
        String(b.bookingId ?? b.id) === createdBookingId ||
        (b.holdId !== undefined && String(b.holdId) === String(hold.holdId))
    );
    expect(confirmed).toBeTruthy();
    expect(String(confirmed.status).toUpperCase()).toBe('CONFIRMED');
    expect(Number(confirmed.totalPrice)).toBe(520000);

    // Second player opens UI-06 and sees all 5 slots as BOOKED and disabled (AC-19, BR-06)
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
        await expect(btn).toHaveAttribute('data-status', 'BOOKED');
        await expect(btn).toBeDisabled();
      }
    } finally {
      await p2Context.close();
    }
  });

  test('TC-313 (UC-06): expired hold blocks Confirm, rejects late confirm API, releases slots, and allows reselection', async ({
    page,
    request,
  }) => {
    await installTestClock(page);
    const p1Token = await signInPlayerInBrowser(page, request, FIXTURE.player1);

    // Snapshot seeded Player 1 booking IDs before staging hold (seeds/test.sql includes 4 seeded P1 bookings)
    const bookingsBefore = await listMyBookingsViaApi(request, { token: p1Token });
    const beforeList = Array.isArray(bookingsBefore) ? bookingsBefore : (bookingsBefore.items ?? []);
    const beforeIds = beforeList.map((b) => String(b.bookingId ?? b.id)).sort();

    // Stage active single-slot hold on Court 1 18:00 (100,000 VND)
    const hold = await createHoldViaApi(request, {
      token: p1Token,
      facilityId: FIXTURE.facilityId,
      selections: [
        {
          courtId: FIXTURE.court1.id,
          slotStartTimes: [vnSlotToIsoUtc(FIXTURE.date, '18:00')],
        },
      ],
    });
    expect(hold.holdId).toBeTruthy();

    // Open UI-07 and confirm hold is initially active
    const response = await page.goto(`/holds/${hold.holdId}`);
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole('heading', { name: /Giữ chỗ tạm thời và xác nhận/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xác nhận đặt sân' })).toBeEnabled();

    // Expire hold in DB safely: shifts both created_at and expires_at together to preserve
    // PA5-02 (#80) CHECK (expires_at = created_at + interval '5 minutes')
    await expireHoldSafelyInDb(hold.holdId);

    // Late API confirm attempt must be rejected with 409 (HOLD_EXPIRED or HOLD_INVALID_STATE) and create 0 bookings
    const lateConfirm = await confirmHoldViaApi(request, {
      token: p1Token,
      holdId: hold.holdId,
    });
    expect(lateConfirm.status).toBe(409);
    expect(['HOLD_EXPIRED', 'HOLD_INVALID_STATE']).toContain(lateConfirm.body?.error?.code ?? lateConfirm.body?.code);

    const bookingsAfterExpiry = await listMyBookingsViaApi(request, { token: p1Token });
    const bookingList = Array.isArray(bookingsAfterExpiry)
      ? bookingsAfterExpiry
      : (bookingsAfterExpiry.items ?? []);
    const afterIds = bookingList.map((b) => String(b.bookingId ?? b.id)).sort();
    expect(afterIds).toEqual(beforeIds);
    expect(bookingList.some((b) => String(b.holdId) === String(hold.holdId))).toBe(false);

    // Reload UI-07 after expiry: timer must NOT restart and Confirm must never be enabled (TC-127, TC-141)
    const reloadResponse = await page.reload();
    expect(reloadResponse?.ok()).toBe(true);

    const phaseBanner = page.getByTestId('hold-phase');
    await expect(phaseBanner).toBeVisible();
    await expect(phaseBanner).toHaveAttribute('data-phase', /^(expired|releasing|released)$/);

    const confirmBtnAfterExpiry = page.getByRole('button', { name: 'Xác nhận đặt sân' });
    if ((await confirmBtnAfterExpiry.count()) > 0) {
      await expect(confirmBtnAfterExpiry).toBeDisabled();
    }

    // Wait for release completion (ReleaseJob / expiry release) -> phase becomes released (TC-137, AC-20)
    await expect(phaseBanner).toHaveAttribute('data-phase', 'released', { timeout: 10_000 });
    await expect(page.getByTestId('hold-countdown')).toContainText('00:00');

    // Return to UI-06 via "Chọn lại khung giờ" and verify slot is AVAILABLE and selectable again (AC-35)
    const reselectLink = page.getByRole('link', { name: 'Chọn lại khung giờ' });
    await expect(reselectLink).toBeVisible();
    await reselectLink.click();

    await expect(page).toHaveURL(new RegExp(`/facilities/${FIXTURE.facilityId}/select`));
    const slotBtn = slotButton(page, FIXTURE.court1.name, '18:00');
    await expect(slotBtn).toHaveAttribute('data-status', 'AVAILABLE');
    await expect(slotBtn).toBeEnabled();
  });
});
