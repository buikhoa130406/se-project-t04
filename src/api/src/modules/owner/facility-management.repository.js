import { ApiError } from '../../http/api-error.js';

const facilityColumns = `id::text, sport_id::text AS "sportId", name, address, district, description`;
const courtColumns = `id::text, facility_id::text AS "facilityId", name, status`;

export async function transaction(database, action) {
  const client = await database.connect();
  try {
    await client.query('BEGIN');
    const result = await action(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function requireOwnedFacility(client, ownerId, facilityId, lock = false) {
  const { rows } = await client.query(
    `SELECT id, name FROM facility WHERE id = $1 AND owner_id = $2 ${lock ? 'FOR UPDATE' : ''}`,
    [facilityId, ownerId],
  );
  if (!rows.length) throw new ApiError(403, 'NOT_FACILITY_OWNER', 'Facility is outside the owner account.');
  return rows[0];
}

export async function requireActiveCourt(client, facilityId, courtId) {
  const { rowCount } = await client.query(
    "SELECT id FROM court WHERE id = $1 AND facility_id = $2 AND status = 'ACTIVE' FOR UPDATE",
    [courtId, facilityId],
  );
  if (!rowCount) throw new ApiError(404, 'COURT_NOT_FOUND', 'Active court was not found in this facility.');
}

async function replaceAmenities(client, facilityId, amenityIds) {
  await client.query('DELETE FROM facility_amenity WHERE facility_id = $1', [facilityId]);
  await client.query(
    'INSERT INTO facility_amenity (facility_id, amenity_id) SELECT $1, id FROM unnest($2::bigint[]) AS id',
    [facilityId, amenityIds],
  );
}

export async function replaceHours(client, facilityId, openingHours) {
  await client.query('DELETE FROM operating_hours WHERE facility_id = $1', [facilityId]);
  await client.query(
    `INSERT INTO operating_hours (facility_id, day_of_week, open_time, close_time)
     SELECT $1, day, opens, closes
     FROM unnest($2::smallint[], $3::time[], $4::time[]) AS hours(day, opens, closes)`,
    [facilityId, openingHours.map((h) => h.dayOfWeek), openingHours.map((h) => h.openTime), openingHours.map((h) => h.closeTime)],
  );
}

export async function addPrice(client, courtId, input) {
  const { rows } = await client.query(
    `INSERT INTO court_price (court_id, effective_from, amount_per_slot) VALUES ($1, $2, $3)
     RETURNING court_id::text AS "courtId", effective_from AS "effectiveFrom", amount_per_slot AS "amountPerSlot"`,
    [courtId, input.effectiveFrom, input.amountPerSlot],
  );
  return { ...rows[0], amountPerSlot: Number(rows[0].amountPerSlot) };
}

export async function addCourt(client, facilityId, input) {
  const { rows } = await client.query(
    `INSERT INTO court (facility_id, name) VALUES ($1, $2) RETURNING ${courtColumns}`,
    [facilityId, input.name],
  );
  const [court] = rows;
  return { ...court, initialPrice: await addPrice(client, court.id, input.initialPrice) };
}

export async function addFacility(client, ownerId, input) {
  const { rows } = await client.query(
    `INSERT INTO facility (owner_id, sport_id, name, address, district, description)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${facilityColumns}`,
    [ownerId, input.sportId, input.name, input.address, input.district, input.description ?? null],
  );
  const [facility] = rows;
  const amenityIds = input.amenityIds ?? [];
  await replaceAmenities(client, facility.id, amenityIds);
  await replaceHours(client, facility.id, input.operatingHours);
  const courts = [];
  for (const court of input.courts) courts.push(await addCourt(client, facility.id, court));
  return { ...facility, amenityIds, operatingHours: input.operatingHours, courts };
}

export async function updateFacility(client, facilityId, input) {
  const { rows } = await client.query(
    `UPDATE facility SET name = COALESCE($2, name), address = COALESCE($3, address),
       district = COALESCE($4, district), description = CASE WHEN $5 THEN $6 ELSE description END
     WHERE id = $1 RETURNING ${facilityColumns}`,
    [facilityId, input.name, input.address, input.district, 'description' in input, input.description],
  );
  if (input.amenityIds) await replaceAmenities(client, facilityId, input.amenityIds);
  const amenities = await client.query(
    'SELECT amenity_id::text AS id FROM facility_amenity WHERE facility_id = $1 ORDER BY amenity_id',
    [facilityId],
  );
  return { ...rows[0], amenityIds: amenities.rows.map(({ id }) => id) };
}

export async function renameCourt(client, courtId, name) {
  const { rows } = await client.query(
    `UPDATE court SET name = $2 WHERE id = $1 RETURNING ${courtColumns}`, [courtId, name],
  );
  return rows[0];
}
