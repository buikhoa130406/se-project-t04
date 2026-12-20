import { test, expect } from '@playwright/test';
import pg from 'pg';
import { FIXTURE, E2E_API_URL, installTestClock, resetTestDatabase, vnSlotToIsoUtc } from './fixtures/booking-fixture.js';

test.use({ channel: 'chrome' });
const stamp = (date, time) => vnSlotToIsoUtc(date, time);
const auth = token => ({ Authorization: `Bearer ${token}` });
async function query(sql, params = []) {
  const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
  try { return (await pool.query(sql, params)).rows; } finally { await pool.end(); }
}
async function token(request, user) {
  const response = await request.post(`${E2E_API_URL}/auth/login`, { data: { email: `${user}@test.courtconnect.local`, password: FIXTURE.player1.password } });
  expect(response.status()).toBe(200);
  return (await response.json()).accessToken;
}
async function ownerLogin(page) {
  await page.goto('/login');
  await page.locator('input[name=email]').fill('owner1@test.courtconnect.local');
  await page.locator('input[name=password]').fill(FIXTURE.player1.password);
  await page.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/$/);
}
function slot(page, time) {
  return page.locator('section:has(> h3)').filter({ has: page.getByRole('heading', { name: 'Court 1', exact: true }) }).getByRole('button', { name: new RegExp(`^${time} –`) });
}
test.beforeEach(async ({ page }) => { resetTestDatabase(); await installTestClock(page); });

test('TC-232 decline warning preserves booking, schedule and notification state', async ({ page }) => {
  await ownerLogin(page);
  await page.goto('/owner/schedule?facilityId=1&date=2026-12-21');
  const before = await query('SELECT id,status FROM booking ORDER BY id');
  const entries = await query('SELECT * FROM schedule_entry ORDER BY id');
  const notices = await query('SELECT count(*)::int AS n FROM notification');
  await expect(slot(page,'18:00')).toContainText('Đã đặt');
  await slot(page,'18:00').click();
  await page.getByRole('button',{name:'Xem trước',exact:true}).click();
  await expect(page.getByText('Các đơn sau sẽ bị hủy toàn bộ và người đặt sẽ nhận thông báo.')).toBeVisible();
  await page.getByRole('button',{name:'Quay lại',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Xem trước thay đổi'})).toHaveCount(0);
  expect(await query('SELECT id,status FROM booking ORDER BY id')).toEqual(before);
  expect(await query('SELECT * FROM schedule_entry ORDER BY id')).toEqual(entries);
  expect(await query('SELECT count(*)::int AS n FROM notification')).toEqual(notices);
  await page.reload();
  await expect(slot(page,'18:00')).toContainText('Đã đặt');
});

test('TC-262 reload direct hold and confirm within 60 minutes', async ({ page }) => {
  await ownerLogin(page);
  await page.goto('/owner/direct-booking?facilityId=1&date=2026-12-20');
  await expect(slot(page,'09:30')).toContainText('Trống');
  await slot(page,'09:30').click();
  await page.getByRole('button',{name:'Giữ chỗ',exact:true}).click();
  const heading=page.getByRole('heading',{name:/Giữ chỗ #/});
  await expect(heading).toBeVisible();
  const headingText=await heading.innerText();
  const id=headingText.match(/#(\d+)/)[1];
  await page.reload();
  await expect(heading).toHaveText(headingText);
  await expect(page.getByRole('button',{name:'Xác nhận đặt sân'})).toBeEnabled();
  await page.getByRole('button',{name:'Xác nhận đặt sân'}).click();
  await expect(page.getByRole('status')).toContainText('Đặt tại quầy thành công');
  const rows=await query('SELECT source,status FROM booking WHERE hold_id=$1',[id]);
  expect(rows).toEqual([{ source:'IN_PERSON', status:'CONFIRMED' }]);
  await expect(slot(page,'09:30')).toContainText('Đã đặt');
});

test('TC-280 cross-owner schedule preview rejected without changes', async ({ request }) => {
  const other=await token(request,'owner2');
  const before=await query('SELECT * FROM schedule_entry ORDER BY id');
  const response=await request.post(`${E2E_API_URL}/owner/facilities/1/schedule-changes/preview`,{headers:auth(other),data:{change:{type:'BLOCK',courtId:'1',startTime:stamp('2026-12-21','18:00'),endTime:stamp('2026-12-21','18:30')}}});
  expect(response.status()).toBe(403);
  expect(await query('SELECT * FROM schedule_entry ORDER BY id')).toEqual(before);
});

