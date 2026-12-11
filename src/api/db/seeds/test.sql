-- =====================================================================
-- Deterministic Test Fixture for CourtConnect (PA5-02 / PA4 §2.5.2)
-- Aligned with:
--   - PA4 Test Plan §2.5.2
--   - PA4 account-discovery.md §1.3 (F1, F2, F3, F4; P1, O1)
--   - PA4 booking.md §2.1 (F1, C1, C2, F2, P1, P2; D = 2026-12-20 +07)
--   - PA4 owner-management.md §1.3 (owner1=F1, owner2=F2)
--
-- Synthetic test password for all seeded users: "TestPass123!"
-- Bcrypt hash ($2b$10$...) complies with NFR-05.
-- Simulated anchor date D = 2026-12-20 (Asia/Ho_Chi_Minh, UTC+7).
-- Note: C1 & C2 slots 18:00-20:30 on D=2026-12-20 are kept AVAILABLE
--       for TC-101, TC-102, TC-118, TC-170, TC-301.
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

-- ---------- 1. Synthetic Users ----------
-- Fixed IDs agreed across PA5-04, PA5-05, PA5-07:
--   1 = O1 (owner1@test.courtconnect.local, phone 0900000002)
--   2 = O2 (owner2@test.courtconnect.local, phone 0900000003)
--   3 = P1 (player1@test.courtconnect.local, phone 0900000001)
--   4 = P2 (player2@test.courtconnect.local, phone 0900000004)
INSERT INTO app_user (id, name, email, phone, password_hash, role) OVERRIDING SYSTEM VALUE VALUES
  (1, 'Owner One',  'owner1@test.courtconnect.local',  '0900000002', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'FACILITY_OWNER'),
  (2, 'Owner Two',  'owner2@test.courtconnect.local',  '0900000003', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'FACILITY_OWNER'),
  (3, 'Player One', 'player1@test.courtconnect.local', '0900000001', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'PLAYER'),
  (4, 'Player Two', 'player2@test.courtconnect.local', '0900000004', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'PLAYER');

-- ---------- 2. Sports ----------
INSERT INTO sport (id, name) OVERRIDING SYSTEM VALUE VALUES
  (1, 'Badminton'),
  (2, 'Football');

-- ---------- 3. Amenities ----------
INSERT INTO amenity (id, name) OVERRIDING SYSTEM VALUE VALUES
  (1, 'Parking'),
  (2, 'Showers'),
  (3, 'Water');

-- ---------- 4. Facilities ----------
--   1 = F1 "CourtConnect Center" (O1, Badminton, Thủ Đức, Parking + Showers, 06:00-22:00 Mon-Sun)
--   2 = F2 "Eastside Arena"      (O2, Football,  Quận 7,  Parking,           06:00-22:00 Mon-Sun)
--   3 = F3 "North Badminton Club"(O1, Badminton, Thủ Đức, Water,             06:00-22:00 Mon-Sat; Sun closed for TC-054)
--   4 = F4 "South Badminton Hub" (O2, Badminton, Thủ Đức, Parking only — partial match for TC-044 AND filter)
INSERT INTO facility (id, owner_id, sport_id, name, address, district, description) OVERRIDING SYSTEM VALUE VALUES
  (1, 1, 1, 'CourtConnect Center',  '100 Test St', 'Thủ Đức', 'Primary test badminton facility'),
  (2, 2, 2, 'Eastside Arena',       '200 Test St', 'Quận 7',  'Cross-owner and football test facility'),
  (3, 1, 1, 'North Badminton Club', '300 Test St', 'Thủ Đức', 'Second branch of Owner 1; closed on Sunday'),
  (4, 2, 1, 'South Badminton Hub',  '400 Test St', 'Thủ Đức', 'Partial amenity match facility for TC-044');

-- ---------- 5. Facility Amenities ----------
INSERT INTO facility_amenity (facility_id, amenity_id) VALUES
  (1, 1), (1, 2),
  (2, 1),
  (3, 3),
  (4, 1);

-- ---------- 6. Operating Hours ----------
-- F1, F2, F4: 06:00-22:00 Monday (1) through Sunday (7)
INSERT INTO operating_hours (facility_id, day_of_week, open_time, close_time)
SELECT f.id, d.dow, '06:00'::time, '22:00'::time
FROM (VALUES (1), (2), (4)) AS f(id)
CROSS JOIN generate_series(1, 7) AS d(dow);

-- F3: 06:00-22:00 Monday (1) through Saturday (6); Sunday (7) intentionally omitted (TC-054)
INSERT INTO operating_hours (facility_id, day_of_week, open_time, close_time)
SELECT 3, d.dow, '06:00'::time, '22:00'::time
FROM generate_series(1, 6) AS d(dow);

-- ---------- 7. Courts ----------
--   1 = C1 (F1, ACTIVE)  - price split at 18:30 on D=2026-12-20 (100k -> 120k)
--   2 = C2 (F1, ACTIVE)  - flat 100k
--   3 = C3 (F1, DELETED) - soft-deleted court for TC-055, TC-109, TC-234
--   4 = C4 (F2, ACTIVE)  - cross-facility / cross-owner tests
--   5 = C5 (F3, ACTIVE)  - second branch of O1
--   6 = C6 (F4, ACTIVE)  - partial amenity facility
INSERT INTO court (id, facility_id, name, status, deleted_at) OVERRIDING SYSTEM VALUE VALUES
  (1, 1, 'Court 1',         'ACTIVE',  NULL),
  (2, 1, 'Court 2',         'ACTIVE',  NULL),
  (3, 1, 'Court 3 Deleted', 'DELETED', '2026-12-01 00:00:00+07'),
  (4, 2, 'Court A',         'ACTIVE',  NULL),
  (5, 3, 'North Court 1',   'ACTIVE',  NULL),
  (6, 4, 'South Court 1',   'ACTIVE',  NULL);

-- ---------- 8. Historical Court Prices ----------
-- C1: 100,000 before 2026-12-20 18:30+07; 120,000 from 2026-12-20 18:30+07 (PA3 DB-ATOM-06 / PA4 BVA-12)
-- Plus an earlier historical tier (80,000 from 2026-01-01) to test price history preservation (TC-151/152)
INSERT INTO court_price (court_id, effective_from, amount_per_slot) VALUES
  (1, '2026-01-01 00:00:00+07',  80000.00),
  (1, '2026-12-01 00:00:00+07', 100000.00),
  (1, '2026-12-20 18:30:00+07', 120000.00),
  (2, '2026-01-01 00:00:00+07', 100000.00),
  (3, '2026-01-01 00:00:00+07', 100000.00),
  (4, '2026-01-01 00:00:00+07', 150000.00),
  (5, '2026-01-01 00:00:00+07',  90000.00),
  (6, '2026-01-01 00:00:00+07',  95000.00);

-- ---------- 9. Time-Boundary & State-Matrix Fixtures (Anchor Date D = 2026-12-20 +07) ----------
-- Keep P1 & P2 free of ACTIVE holds so UC-05 tests can create holds immediately (DB-CON-02).
-- Seeded bookings & blocks on D=2026-12-20 and D+1=2026-12-21:
--   Hold 1 / Booking 1 (P1, CONFIRMED, APP):
--     C1 2026-12-20 10:00-11:00+07 (price snapshot 80,000 from historical tier -> TC-151/152)
--   Hold 2 / Booking 2 (P1, CONFIRMED, APP, multi-court):
--     C1 2026-12-21 18:00-19:00+07 & C2 2026-12-21 19:00-20:00+07
--     (used for 3-hour cancel BVA TC-157/158/159/160/161 with injected serverNow = 2026-12-21 15:00+07)
--   Hold 3 / Booking 3 (P2, CONFIRMED, APP):
--     C2 2026-12-20 10:00-11:00+07 (used for cross-player isolation TC-149/153/162)
--   Hold 4 / Booking 4 (P1, CANCELLED_BY_OWNER, APP):
--     C2 2026-12-20 14:00-15:00+07 (inactive BOOKING + active BLOCK + Notification 1 -> TC-150/156/275)
--   Hold 5 / Booking 5 (P1, CONFIRMED, past/completed):
--     C1 2026-12-10 08:00-09:00+07 (derived "Completed" state -> TC-150/164)
INSERT INTO hold (id, user_id, facility_id, source, status, created_at, expires_at) OVERRIDING SYSTEM VALUE VALUES
  (1, 3, 1, 'APP', 'CONFIRMED', '2026-11-25 10:00:00+07', '2026-11-25 10:05:00+07'),
  (2, 3, 1, 'APP', 'CONFIRMED', '2026-12-15 10:00:00+07', '2026-12-15 10:05:00+07'),
  (3, 4, 1, 'APP', 'CONFIRMED', '2026-12-15 11:00:00+07', '2026-12-15 11:05:00+07'),
  (4, 3, 1, 'APP', 'CONFIRMED', '2026-12-15 12:00:00+07', '2026-12-15 12:05:00+07'),
  (5, 3, 1, 'APP', 'CONFIRMED', '2026-12-09 08:00:00+07', '2026-12-09 08:05:00+07');

INSERT INTO booking (id, hold_id, user_id, facility_id, source, status, created_at, cancelled_at, cancel_reason) OVERRIDING SYSTEM VALUE VALUES
  (1, 1, 3, 1, 'APP', 'CONFIRMED',          '2026-11-25 10:02:00+07', NULL,                     NULL),
  (2, 2, 3, 1, 'APP', 'CONFIRMED',          '2026-12-15 10:02:00+07', NULL,                     NULL),
  (3, 3, 4, 1, 'APP', 'CONFIRMED',          '2026-12-15 11:02:00+07', NULL,                     NULL),
  (4, 4, 3, 1, 'APP', 'CANCELLED_BY_OWNER', '2026-12-15 12:02:00+07', '2026-12-16 09:00:00+07', 'BLOCKED_PERIOD'),
  (5, 5, 3, 1, 'APP', 'CONFIRMED',          '2026-12-09 08:02:00+07', NULL,                     NULL);

INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, hold_id, booking_id, blocked_by, unit_price, is_active) VALUES
  -- Booking 1: historical price snapshot 80,000 (before Dec 1 price hike to 100,000)
  (1, 1, '2026-12-20 10:00:00+07', '2026-12-20 11:00:00+07', 'BOOKING', 1, 1, NULL,  80000.00, true),
  -- Booking 2: multi-court with different start times (earliest = 18:00 on C1)
  (1, 1, '2026-12-21 18:00:00+07', '2026-12-21 19:00:00+07', 'BOOKING', 2, 2, NULL, 120000.00, true),
  (2, 1, '2026-12-21 19:00:00+07', '2026-12-21 20:00:00+07', 'BOOKING', 2, 2, NULL, 100000.00, true),
  -- Booking 3: Player 2's booking
  (2, 1, '2026-12-20 10:00:00+07', '2026-12-20 11:00:00+07', 'BOOKING', 3, 3, NULL, 100000.00, true),
  -- Booking 4 (inactive after owner cancel) + active BLOCK by Owner 1
  (2, 1, '2026-12-20 14:00:00+07', '2026-12-20 15:00:00+07', 'BOOKING', 4, 4, NULL, 100000.00, false),
  (2, 1, '2026-12-20 14:00:00+07', '2026-12-20 15:00:00+07', 'BLOCK',   NULL, NULL, 1, NULL,    true),
  -- Booking 5: past booking (derived Completed)
  (1, 1, '2026-12-10 08:00:00+07', '2026-12-10 09:00:00+07', 'BOOKING', 5, 5, NULL, 100000.00, true);

INSERT INTO notification (id, user_id, booking_id, reason, message, is_read, affected_items, created_at) OVERRIDING SYSTEM VALUE VALUES
  (
    1, 3, 4, 'BLOCKED_PERIOD',
    'Owner blocked Court 2 for maintenance (14:00-15:00).',
    false,
    '[{"courtId":"2","courtName":"Court 2","startTime":"2026-12-20T07:00:00.000Z","endTime":"2026-12-20T08:00:00.000Z"}]'::jsonb,
    '2026-12-16 09:00:00+07'
  );

-- Synchronize all identity sequences so new inserts start cleanly after seeded IDs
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
