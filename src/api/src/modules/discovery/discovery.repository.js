export function createDiscoveryRepository(database) {
  if (!database || typeof database.query !== 'function') {
    throw new TypeError('Discovery repository requires a database query interface.');
  }

  return {
    async listFilterMetadata() {
      const [sportsResult, amenitiesResult, districtsResult] = await Promise.all([
        database.query('SELECT id, name FROM sport ORDER BY id ASC'),
        database.query('SELECT id, name FROM amenity ORDER BY id ASC'),
        database.query('SELECT DISTINCT district FROM facility ORDER BY district ASC'),
      ]);

      return {
        sports: sportsResult.rows,
        amenities: amenitiesResult.rows,
        districts: districtsResult.rows,
      };
    },

    async searchFacilities({ sportId, district, keyword, amenityIds, limit, offset, nowIso }) {
      const conditions = [];
      const params = [];

      if (sportId !== null) {
        params.push(sportId);
        conditions.push(`f.sport_id = $${params.length}::bigint`);
      }
      if (district !== null) {
        params.push(district);
        conditions.push(`f.district = $${params.length}`);
      }
      if (keyword !== null) {
        params.push(`%${keyword}%`);
        conditions.push(`(f.name ILIKE $${params.length} OR f.address ILIKE $${params.length})`);
      }
      if (amenityIds.length > 0) {
        params.push(amenityIds);
        const arrIdx = params.length;
        params.push(amenityIds.length);
        const lenIdx = params.length;
        conditions.push(
          `f.id IN (
            SELECT fa.facility_id
            FROM facility_amenity fa
            WHERE fa.amenity_id = ANY($${arrIdx}::bigint[])
            GROUP BY fa.facility_id
            HAVING COUNT(DISTINCT fa.amenity_id) = $${lenIdx}
          )`,
        );
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const countResult = await database.query(
        `SELECT COUNT(*)::int AS total FROM facility f ${whereClause}`,
        params,
      );
      const total = Number(countResult.rows[0]?.total ?? 0);

      const dataParams = [...params, nowIso, limit, offset];
      const nowIdx = params.length + 1;
      const limitIdx = params.length + 2;
      const offsetIdx = params.length + 3;

      const listResult = await database.query(
        `SELECT
           f.id,
           f.name,
           f.address,
           f.district,
           f.sport_id,
           s.name AS sport_name,
           (
             SELECT MIN(cp.amount_per_slot)
             FROM court c
             JOIN LATERAL (
               SELECT amount_per_slot
               FROM court_price
               WHERE court_id = c.id AND effective_from <= $${nowIdx}::timestamptz
               ORDER BY effective_from DESC
               LIMIT 1
             ) cp ON true
             WHERE c.facility_id = f.id AND c.status = 'ACTIVE'
           ) AS min_price,
           (
             SELECT MIN(oh.open_time) FROM operating_hours oh WHERE oh.facility_id = f.id
           ) AS open_time,
           (
             SELECT MAX(oh.close_time) FROM operating_hours oh WHERE oh.facility_id = f.id
           ) AS close_time,
           COALESCE(
             (
               SELECT ARRAY_AGG(a.name ORDER BY a.id)
               FROM facility_amenity fa
               JOIN amenity a ON a.id = fa.amenity_id
               WHERE fa.facility_id = f.id
             ),
             ARRAY[]::text[]
           ) AS amenities
         FROM facility f
         JOIN sport s ON s.id = f.sport_id
         ${whereClause}
         ORDER BY f.id ASC
         LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        dataParams,
      );

      return { rows: listResult.rows, total };
    },

    async findFacilityById(facilityId) {
      const result = await database.query(
        `SELECT f.id, f.name, f.address, f.district, f.description, f.sport_id, s.name AS sport_name
         FROM facility f
         JOIN sport s ON s.id = f.sport_id
         WHERE f.id = $1::bigint`,
        [facilityId],
      );
      return result.rows[0] ?? null;
    },

    async findFacilityRelations(facilityId, nowIso) {
      const [amenitiesResult, hoursResult, courtsResult] = await Promise.all([
        database.query(
          `SELECT a.id, a.name
           FROM facility_amenity fa
           JOIN amenity a ON a.id = fa.amenity_id
           WHERE fa.facility_id = $1::bigint
           ORDER BY a.id ASC`,
          [facilityId],
        ),
        database.query(
          `SELECT day_of_week, open_time, close_time
           FROM operating_hours
           WHERE facility_id = $1::bigint
           ORDER BY day_of_week ASC`,
          [facilityId],
        ),
        database.query(
          `SELECT c.id, c.name, c.status,
                  (
                    SELECT cp.amount_per_slot
                    FROM court_price cp
                    WHERE cp.court_id = c.id AND cp.effective_from <= $2::timestamptz
                    ORDER BY cp.effective_from DESC
                    LIMIT 1
                  ) AS current_price_per_slot
           FROM court c
           WHERE c.facility_id = $1::bigint AND c.status = 'ACTIVE'
           ORDER BY c.id ASC`,
          [facilityId, nowIso],
        ),
      ]);

      return {
        amenities: amenitiesResult.rows,
        operatingHours: hoursResult.rows,
        courts: courtsResult.rows,
      };
    },

    async facilityExists(facilityId) {
      const result = await database.query('SELECT id FROM facility WHERE id = $1::bigint', [
        facilityId,
      ]);
      return result.rows.length > 0;
    },

    async findScheduleDayContext(facilityId, dayOfWeek) {
      const [hoursResult, courtsResult] = await Promise.all([
        database.query(
          `SELECT open_time, close_time
           FROM operating_hours
           WHERE facility_id = $1::bigint AND day_of_week = $2`,
          [facilityId, dayOfWeek],
        ),
        database.query(
          `SELECT id, name
           FROM court
           WHERE facility_id = $1::bigint AND status = 'ACTIVE'
           ORDER BY id ASC`,
          [facilityId],
        ),
      ]);

      return {
        hours: hoursResult.rows[0] ?? null,
        courts: courtsResult.rows,
      };
    },

    async findActiveEntriesAndPrices(facilityId, courtIds, dayStartIso, dayEndIso) {
      const [entriesResult, pricesResult] = await Promise.all([
        database.query(
          `SELECT court_id, start_time, end_time, entry_type
           FROM schedule_entry
           WHERE facility_id = $1::bigint
             AND court_id = ANY($2::bigint[])
             AND is_active = true
             AND start_time < $4::timestamptz
             AND end_time > $3::timestamptz`,
          [facilityId, courtIds, dayStartIso, dayEndIso],
        ),
        database.query(
          `SELECT court_id, effective_from, amount_per_slot
           FROM court_price
           WHERE court_id = ANY($1::bigint[])
             AND effective_from <= $2::timestamptz
           ORDER BY court_id ASC, effective_from ASC`,
          [courtIds, dayEndIso],
        ),
      ]);

      return {
        entries: entriesResult.rows,
        prices: pricesResult.rows,
      };
    },
  };
}
