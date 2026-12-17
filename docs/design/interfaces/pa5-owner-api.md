# PA5 owner API integration

This implementation follows the [PA3 interface contract](api-contract.md#owner-management-and-direct-bookings-api-own). It uses decimal-string IDs, a verified `FACILITY_OWNER` principal and the common `/api/v1` prefix.

## Facility and pricing payloads

`POST /api/v1/owner/facilities` takes the opening-hour rows and initial prices with the facility. The operation commits as a unit.

```json
{
  "name": "Match Point",
  "address": "123 Example Street",
  "district": "District 5",
  "sportId": "1",
  "amenityIds": ["1"],
  "operatingHours": [{"dayOfWeek": 1, "openTime": "08:00", "closeTime": "20:00"}],
  "courts": [{"name": "Court A", "initialPrice": {"amountPerSlot": 80000, "effectiveFrom": "2026-12-01T00:00:00Z"}}]
}
```

- `PATCH /owner/facilities/:facilityId`: supplied profile fields among `name`, `address`, `district`, `description` and `amenityIds` are updated. An empty amenity array clears that group.
- `POST /owner/facilities/:facilityId/courts`: sends the same court shape as the creation payload. `PATCH .../courts/:courtId` takes `{"name":"Court B"}`.
- `PUT /owner/facilities/:facilityId/courts/:courtId/price`: sends `amountPerSlot` and UTC `effectiveFrom`. The existing historical rows are preserved. Availability selects a price at each slot start.

## Router wiring

`createOwnerRouter({ database, authenticate })` expects the #65 authentication middleware to set `request.user = { id, role }` from a verified session. Mount the signed-in router via `createApp({ database, routers: [...] })`. The standalone foundation leaves it unmounted until that integration is available. Integration tests inject fixture identities in the test app and use a dedicated PostgreSQL schema.

With a PostgreSQL 16 test server and `TEST_DATABASE_URL` set, run `npm run test:integration -w @courtconnect/api`.

## Schedule changes and direct booking

1. `POST /owner/facilities/:facilityId/schedule-changes/preview` takes `{ "change": { "type": "BLOCK", "courtId": "1", "startTime": "2026-12-12T03:00:00Z", "endTime": "2026-12-12T04:00:00Z" } }`. For `OPERATING_HOURS`, send the complete `operatingHours` array. For `DELETE_COURT`, send `courtId`.
2. Show the returned `affectedBookings` and pass the returned `expectedBookingIds` with the same `change` to `POST .../schedule-changes/apply`. Use a UUID v4 `Idempotency-Key`. If the server returns `409 AFFECTED_BOOKINGS_CHANGED`, show the updated list in `error.details` and use a new key for the owner's next confirmation.
3. `409 AFFECTED_HOLDS_ACTIVE` asks the owner to wait for release and preview again. `422 BLOCK_DEADLINE_PASSED` and `422 BOOKING_TOO_SOON` indicate the block or an affected booking is inside the 24-hour limit.

For UC-13, call `POST .../direct-holds` with the PA3 `selections` shape and `POST .../direct-holds/:holdId/confirm`, each with a separate UUID v4 key. The owner router checks facility and hold ownership. Pass the BookingService from #84 as `booking` to createOwnerRouter. The adapter checks ownership, hold source and facility before dispatch. The booking service owns each write transaction and its idempotency record.

- `createHold(ownerId, 'FACILITY_OWNER', facilityId, selections, true, { path, idempotencyKey })`
- `confirmBooking(ownerId, holdId, true, { path, idempotencyKey })`
- Both return `{ httpStatus, body, replayed }`. On a successful hold replay, read `getHoldById(ownerId, holdId)` for current status and expiry. AppError is translated to ApiError with the same status, code and details.

The isolated adapter tests use PostgreSQL for ownership checks and a stub for BookingService. Verify locking against simultaneous schedule changes, retry and actual booking persistence with #84 at integration time.
