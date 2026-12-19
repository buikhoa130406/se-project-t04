import { test, expect } from '@playwright/test';
import { FIXTURE, installTestClock, resetTestDatabase, slotButton } from './fixtures/booking-fixture.js';

const calendar = '/owner/schedule?facilityId=1&date=2026-12-21';
const counter = '/owner/direct-booking?facilityId=1&date=2026-12-20';
const facilityInput = page => page.locator('input[name=facilityId]');
const dateInput = page => page.locator('input[name=date]');

async function login(page) {
  await page.goto('/login');
  await page.locator('input[name=email]').fill('owner1@test.courtconnect.local');
  await page.locator('input[name=password]').fill(FIXTURE.player1.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function expectSingleToolbar(page, date) {
  await expect(facilityInput(page)).toHaveCount(1);
  await expect(dateInput(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name:'Tải lịch', exact:true })).toHaveCount(1);
  await expect(page.getByRole('button', { name:'Tải lịch', exact:true })).toBeEnabled();
  await expect(facilityInput(page)).toHaveValue('1');
  await expect(dateInput(page)).toHaveValue(date);
}

function ownerSlot(page, time) {
  return page.locator('section:has(> h3)').filter({ has: page.getByRole('heading', { name:'Court 1', exact:true }) }).getByRole('button', {name:new RegExp(`^${time} –`)});
}

for (const installClock of [false, true]) {
  test(`DEF-06: repeated schedule updates keep a single toolbar (browser clock installed=${installClock})`, async ({ page }) => {
    resetTestDatabase();
    if (installClock) await installTestClock(page);
    await login(page);
    await page.goto(calendar);
    await expect(ownerSlot(page, '06:00')).toBeVisible();
    await expectSingleToolbar(page, '2026-12-21');

    for (const opening of ['07:00', '08:00']) {
      await page.getByLabel('Thao tác').selectOption('OPERATING_HOURS');
      await page.getByLabel('Mở cửa Thứ 2').fill(opening);
      await page.getByRole('button', {name:'Xem trước',exact:true}).click();
      await page.getByRole('button', {name:'Xác nhận thay đổi'}).click();
      await expect(page.getByRole('status')).toContainText('Đã cập nhật lịch sân');
      await expect(ownerSlot(page, opening)).toBeVisible();
      await expect(ownerSlot(page, '06:00')).toHaveCount(0);
      await expectSingleToolbar(page, '2026-12-21');
    }

    await dateInput(page).fill('2026-12-22');
    await page.getByRole('button', {name:'Tải lịch',exact:true}).click();
    await expect(page).toHaveURL(/date=2026-12-22/);
    await expect(ownerSlot(page, '06:00')).toBeVisible();
    await expectSingleToolbar(page,'2026-12-22');

    await dateInput(page).fill('2026-12-21');
    await page.getByRole('button', {name:'Tải lịch',exact:true}).click();
    await expect(page).toHaveURL(/date=2026-12-21/);
    await expect(ownerSlot(page,'08:00')).toBeVisible();
    await expect(ownerSlot(page,'07:00')).toHaveCount(0);
    await expectSingleToolbar(page,'2026-12-21');
  });
}

test('DEF-06: counter booking confirmation and reload keep single toolbar and booked state', async ({ page }) => {
  resetTestDatabase();
  await installTestClock(page);
  await login(page);
  await page.goto(counter);
  await expect(ownerSlot(page,'09:30')).toContainText('Trống');
  await expectSingleToolbar(page,'2026-12-20');
  await ownerSlot(page,'09:30').click();
  await page.getByRole('button', {name:'Giữ chỗ',exact:true}).click();
  await expect(page.getByRole('heading', {name:/Giữ chỗ #/})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', {name:/Giữ chỗ #/})).toBeVisible();
  await expectSingleToolbar(page,'2026-12-20');
  await page.getByRole('button', {name:'Xác nhận đặt sân'}).click();
  await expect(page.getByRole('status')).toContainText('Đặt tại quầy thành công');
  await expect(ownerSlot(page,'09:30')).toContainText('Đã đặt');
  await expectSingleToolbar(page,'2026-12-20');
  await page.goto('/');
  await page.getByRole('button',{name:'Đăng xuất'}).click();
  await page.goto('/facilities/1/select?date=2026-12-20');
  await expect(slotButton(page,'Court 1','09:30')).toHaveAttribute('data-status','BOOKED');
});
