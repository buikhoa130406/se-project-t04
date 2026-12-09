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
