import { expect, test } from '@playwright/test';
import { E2E_API_URL, FIXTURE, resetTestDatabase } from './fixtures/booking-fixture.js';

/**
 * Browser Smoke Tests (PA5-09 / #71)
 * Verifies:
 *  - SMOKE-01: Home page (UI-01) returns HTTP 2xx, renders CourtConnect content (not NotFound), zero pageerror
 *  - SMOKE-02: Integrated Discovery (/facilities) & Court Selection (/facilities/:id/select) return HTTP 2xx,
 *              render page-specific headings & controls (fails honestly on #75 bare shell or 404/NotFound SPA)
 *  - SMOKE-03: Live API /api/v1/health returns HTTP 200 with { status: 'ok', database: 'ready' }
 */

const NOT_FOUND_PATTERN = /không tìm thấy trang|404|not found/i;

test.describe('App Shell & Booking Route Smoke (PA5-09)', () => {
  test('SMOKE-01: Home page (UI-01) loads cleanly with CourtConnect content and zero runtime errors', async ({
    page,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const response = await page.goto('/');
    expect(response?.ok()).toBe(true);

    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toBeVisible();
    await expect(heading).not.toContainText(NOT_FOUND_PATTERN);
    await expect(page.getByText(/CourtConnect/i).first()).toBeVisible();
    await expect(page.locator('[role="status"], form').first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('SMOKE-02: Facility search (UI-02) and court selection (UI-06) render real headings and controls', async ({
    page,
  }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const searchResponse = await page.goto('/facilities');
    expect(searchResponse?.ok()).toBe(true);
    const searchHeading = page.getByRole('heading', {
      level: 1,
      name: /Tìm kiếm & lọc cơ sở thể thao/i,
    });
    await expect(searchHeading).toBeVisible();
    await expect(searchHeading).not.toContainText(NOT_FOUND_PATTERN);
    await expect(page.getByLabel(/Môn thể thao/i)).toBeVisible();

    const detailResponse = await page.goto(
      `/facilities/${FIXTURE.facilityId}?date=${FIXTURE.date}`,
    );
    expect(detailResponse?.ok()).toBe(true);
    await expect(page.getByRole('heading', { name: FIXTURE.facilityName })).toBeVisible();
    const selectButton = page.getByRole('button', { name: 'Chọn sân và đặt lịch', exact: true });
    await expect(selectButton).toBeVisible();
    await selectButton.click();
    await expect(page).toHaveURL(new RegExp(`/facilities/${FIXTURE.facilityId}/select\\?date=${FIXTURE.date}$`));
    const selectHeading = page.getByRole('heading', {
      level: 1,
      name: /Chọn sân và khung giờ/i,
    });
    await expect(selectHeading).toBeVisible();
    await expect(selectHeading).not.toContainText(NOT_FOUND_PATTERN);
    await expect(page.getByLabel('Ngày chơi')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tải lại lịch' })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Auth and owner pages use customer-facing labels', async ({ page }) => {
    const documentationCodes = /\b(?:(?:UI|UC|TC)-\d+|PA[0-9]|PR #\d+|API #\d+)\b/;

    await page.goto('/register');
    const roles = page.getByLabel('Vai trò tài khoản');
    await expect(roles.locator('option')).toHaveText(['Người chơi', 'Chủ sân']);
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(documentationCodes);

    await page.goto('/login');
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Người chơi mẫu', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Chủ sân mẫu', exact: true })).toHaveCount(0);
    await expect(page.getByText('Chọn một tài khoản mẫu để thử trên thiết bị này.')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Đăng nhập', exact: true })).toBeVisible();
    await expect(page.locator('main')).not.toContainText(documentationCodes);

    await page.goto('/owner');
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Lịch sân', exact: true })).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('Đăng nhập bằng tài khoản chủ sân');
    await expect(page.locator('body')).not.toContainText(documentationCodes);

    await page.getByRole('button', { name: 'Dùng tài khoản chủ sân mẫu' }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Cơ sở, sân & giá', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Quản lý cơ sở, sân và bảng giá' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cập nhật giá', exact: true }).first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText(documentationCodes);
  });

  test('Registration and login only use real API after an old mock auth session', async ({ page }) => {
    test.skip(!process.env.E2E_CHECK_API, 'Requires the isolated API and PostgreSQL fixture');
    resetTestDatabase();
    await page.addInitScript(() => {
      localStorage.setItem('courtconnect.authMode', 'mock');
      localStorage.setItem('courtconnect.accessToken', 'sample-jwt.3.PLAYER');
      localStorage.setItem('courtconnect.authUser', JSON.stringify({ id: '3', role: 'PLAYER' }));
    });
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Đăng ký tài khoản' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('courtconnect.authMode'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('courtconnect.accessToken'))).toBeNull();

    const email = 'release-auth-check@example.test';
    await page.locator('input[name=name]').fill('Release Auth Check');
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=phone]').fill('0900009911');
    await page.locator('input[name=password]').fill('ReleaseCheck123!');
    const registered = page.waitForResponse((res) => res.url().endsWith('/auth/register') && res.request().method() === 'POST');
    await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
    expect((await registered).status()).toBe(201);
    await expect(page.getByTestId('register-success-notice')).toBeVisible();

    await page.locator('input[name=password]').fill('WrongPassword123!');
    const rejected = page.waitForResponse((res) => res.url().endsWith('/auth/login') && res.request().method() === 'POST');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    expect((await rejected).status()).toBe(401);
    await expect(page.getByTestId('login-error')).toBeVisible();

    await page.locator('input[name=password]').fill('ReleaseCheck123!');
    const loggedIn = page.waitForResponse((res) => res.url().endsWith('/auth/login') && res.request().method() === 'POST');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    const response = await loggedIn;
    expect(response.status()).toBe(200);
    const { accessToken, user } = await response.json();
    expect(user.email).toBe(email);
    expect(accessToken).not.toMatch(/^sample-jwt\./);
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => localStorage.getItem('courtconnect.accessToken'))).toBe(accessToken);
  });

  test('Discovery navigation shows the actual session and logs out only on request', async ({ page }) => {
    test.skip(!process.env.E2E_CHECK_API, 'Requires the isolated API and PostgreSQL fixture');
    await page.goto('/facilities');
    const header = page.locator('header');
    await expect(header.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();
    await header.getByRole('link', { name: 'Đăng nhập', exact: true }).click();
    await page.locator('input[name=email]').fill(FIXTURE.player1.email);
    await page.locator('input[name=password]').fill(FIXTURE.player1.password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    const token = await page.evaluate(() => localStorage.getItem('courtconnect.accessToken'));
    expect(token).toBeTruthy();
    await page.getByRole('button', { name: 'Tìm kiếm cơ sở', exact: true }).click();
    await expect(page).toHaveURL(/\/facilities\?/);
    await expect(header.getByRole('button', { name: 'Đăng xuất', exact: true })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Đăng nhập', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('courtconnect.accessToken'))).toBe(token);
    const me = await page.request.get(`${E2E_API_URL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
    expect(me.status()).toBe(200);
    await page.getByRole('link', { name: 'Xem chi tiết & lịch trống', exact: true }).first().click();
    await page.getByRole('button', { name: 'Chọn sân và đặt lịch', exact: true }).click();
    await expect(page).toHaveURL(/\/select\?date=/);
    await expect(header.getByRole('link', { name: 'Đơn đặt của tôi', exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('courtconnect.accessToken'))).toBe(token);
    await header.getByRole('link', { name: 'Tìm sân', exact: true }).click();
    await header.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
    await expect(header.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('courtconnect.accessToken'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('courtconnect.authUser'))).toBeNull();
  });

  test('SMOKE-03: API health endpoint confirms status=ok and database=ready when backend is running', async ({
    request,
  }) => {
    test.skip(
      !process.env.E2E_CHECK_API,
      'Set E2E_CHECK_API=1 when running against live API server'
    );
    const res = await request.get(`${E2E_API_URL}/health`);
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'ok', database: 'ready' });
  });
});
