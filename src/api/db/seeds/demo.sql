-- =====================================================================
-- Demo Seed Data for CourtConnect (PA5-02)
-- Synthetic data only. Password for all demo accounts: "DemoPass123!"
-- Bcrypt hash ($2b$10$...) generated for "DemoPass123!" (NFR-05 compliant)
-- Safe to run repeatedly after reset/truncate.
-- =====================================================================

BEGIN;

TRUNCATE TABLE
  api_request_result,
  notification,
  schedule_entry,
  booking,
  hold,
  court_price,
  court,
  operating_hours,
  facility_amenity,
  facility,
  amenity,
  sport,
  app_user
RESTART IDENTITY CASCADE;

-- 1. Users (2 Facility Owners + 2 Players)
-- Password plaintext (for demo login only): DemoPass123!
INSERT INTO app_user (id, name, email, phone, password_hash, role) OVERRIDING SYSTEM VALUE VALUES
  (1, 'Nguyễn Văn Chủ 1', 'owner1@demo.courtconnect.local', '0911000001', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'FACILITY_OWNER'),
  (2, 'Trần Thị Chủ 2',   'owner2@demo.courtconnect.local', '0911000002', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'FACILITY_OWNER'),
  (3, 'Lê Minh Người Chơi 1', 'player1@demo.courtconnect.local', '0911000003', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'PLAYER'),
  (4, 'Phạm Thu Người Chơi 2', 'player2@demo.courtconnect.local', '0911000004', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'PLAYER');

-- 2. Sports
INSERT INTO sport (id, name) OVERRIDING SYSTEM VALUE VALUES
  (1, 'Cầu lông'),
  (2, 'Bóng đá'),
  (3, 'Pickleball');

-- 3. Amenities
INSERT INTO amenity (id, name) OVERRIDING SYSTEM VALUE VALUES
  (1, 'Bãi đỗ xe'),
  (2, 'Phòng tắm'),
  (3, 'Nước uống'),
  (4, 'Cho thuê vợt');

-- 4. Facilities (Owner 1 has 2 branches; Owner 2 has 1 facility)
INSERT INTO facility (id, owner_id, sport_id, name, address, district, description) OVERRIDING SYSTEM VALUE VALUES
  (1, 1, 1, 'CourtConnect Center', '123 Võ Văn Ngân, Phường Linh Chiểu', 'Thủ Đức', 'Cụm sân cầu lông tiêu chuẩn thảm PVC, đèn chống chói.'),
  (2, 2, 2, 'Eastside Arena', '45 Nguyễn Thị Thập, Phường Tân Phú', 'Quận 7', 'Sân bóng đá cỏ nhân tạo 5 người và 7 người.'),
  (3, 1, 1, 'North Badminton Club', '88 Kha Vạn Cân, Phường Hiệp Bình Chánh', 'Thủ Đức', 'Chi nhánh 2 của Chủ sân 1, không gian thoáng mát.');

-- 5. Facility Amenities
INSERT INTO facility_amenity (facility_id, amenity_id) VALUES
  (1, 1), (1, 2), (1, 3),
  (2, 1), (2, 3),
  (3, 1), (3, 4);

-- 6. Operating Hours (ISO day_of_week: 1=Mon .. 7=Sun, Asia/Ho_Chi_Minh)
-- Facility 1 & 2: open every day 06:00-22:00
-- Facility 3: open Mon-Sat 06:00-22:00 (Sunday closed)
INSERT INTO operating_hours (facility_id, day_of_week, open_time, close_time)
SELECT f.id, d.dow, '06:00'::time, '22:00'::time
FROM (VALUES (1), (2)) AS f(id)
CROSS JOIN generate_series(1, 7) AS d(dow);

INSERT INTO operating_hours (facility_id, day_of_week, open_time, close_time)
SELECT 3, d.dow, '06:00'::time, '22:00'::time
FROM generate_series(1, 6) AS d(dow);

-- 7. Courts
INSERT INTO court (id, facility_id, name, status, deleted_at) OVERRIDING SYSTEM VALUE VALUES
  (1, 1, 'Sân 1', 'ACTIVE', NULL),
  (2, 1, 'Sân 2', 'ACTIVE', NULL),
  (3, 1, 'Sân 3', 'ACTIVE', NULL),
  (4, 2, 'Sân 5A', 'ACTIVE', NULL),
  (5, 2, 'Sân 5B', 'ACTIVE', NULL),
  (6, 3, 'Sân B1', 'ACTIVE', NULL);
  (7, 3,  'Sân B2', 'ACTIVE', )

-- 8. Historical Court Prices (30-min slot)
-- Court 1 demonstrates price change: 100,000 before 18:30 -> 120,000 from 18:30 on demo date
INSERT INTO court_price (court_id, effective_from, amount_per_slot) VALUES
  (1, '2026-01-01 00:00:00+07', 100000.00),
  (1, (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '18 hours 30 minutes') AT TIME ZONE 'Asia/Ho_Chi_Minh', 120000.00),
  (2, '2026-01-01 00:00:00+07', 100000.00),
  (3, '2026-01-01 00:00:00+07', 90000.00),
  (4, '2026-01-01 00:00:00+07', 180000.00),
  (5, '2026-01-01 00:00:00+07', 180000.00),
  (6, '2026-01-01 00:00:00+07', 95000.00);

-- 9. Sample Bookings, Block & Notification for Demo Walkthrough
-- Upcoming confirmed booking for Player 1 on D+2 09:00-10:00 (Court 1)
INSERT INTO hold (id, user_id, facility_id, source, status, created_at, expires_at) OVERRIDING SYSTEM VALUE VALUES
  (1, 3, 1, 'APP', 'CONFIRMED', now() - interval '1 day', now() - interval '1 day' + interval '5 minutes'),
  (2, 3, 1, 'APP', 'CONFIRMED', now() - interval '2 days', now() - interval '2 days' + interval '5 minutes');

INSERT INTO booking (id, hold_id, user_id, facility_id, source, status, created_at, cancelled_at, cancel_reason) OVERRIDING SYSTEM VALUE VALUES
  (1, 1, 3, 1, 'APP', 'CONFIRMED', now() - interval '1 day', NULL, NULL),
  (2, 2, 3, 1, 'APP', 'CANCELLED_BY_OWNER', now() - interval '2 days', now() - interval '1 day', 'BLOCKED_PERIOD');

INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, hold_id, booking_id, blocked_by, unit_price, is_active) VALUES
  (
    1, 1,
    (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '9 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '10 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    'BOOKING', 1, 1, NULL, 100000.00, true
  ),
  (
    2, 1,
    (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '14 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '15 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    'BOOKING', 2, 2, NULL, 100000.00, false
  ),
  (
    2, 1,
    (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '14 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '15 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
    'BLOCK', NULL, NULL, 1, NULL, true
  );

INSERT INTO notification (user_id, booking_id, reason, message, is_read, affected_items) VALUES
  (
    3, 2, 'BLOCKED_PERIOD',
    'Chủ sân đã khóa Sân 2 để bảo trì hệ thống đèn chiếu sáng.',
    false,
    jsonb_build_array(
      jsonb_build_object(
        'courtId', '2',
        'courtName', 'Sân 2',
        'startTime', (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '14 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh',
        'endTime',   (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') + interval '2 days' + interval '15 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh'
      )
    )
  );

-- Synchronize identity sequences
SELECT setval(pg_get_serial_sequence('app_user', 'id'),       (SELECT COALESCE(MAX(id), 1) FROM app_user));
SELECT setval(pg_get_serial_sequence('sport', 'id'),          (SELECT COALESCE(MAX(id), 1) FROM sport));
SELECT setval(pg_get_serial_sequence('amenity', 'id'),        (SELECT COALESCE(MAX(id), 1) FROM amenity));
SELECT setval(pg_get_serial_sequence('facility', 'id'),       (SELECT COALESCE(MAX(id), 1) FROM facility));
SELECT setval(pg_get_serial_sequence('court', 'id'),          (SELECT COALESCE(MAX(id), 1) FROM court));
SELECT setval(pg_get_serial_sequence('hold', 'id'),           (SELECT COALESCE(MAX(id), 1) FROM hold));
SELECT setval(pg_get_serial_sequence('booking', 'id'),        (SELECT COALESCE(MAX(id), 1) FROM booking));
SELECT setval(pg_get_serial_sequence('schedule_entry', 'id'), (SELECT COALESCE(MAX(id), 1) FROM schedule_entry));
SELECT setval(pg_get_serial_sequence('notification', 'id'),   (SELECT COALESCE(MAX(id), 1) FROM notification));

COMMIT;
