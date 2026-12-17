import { performance } from 'node:perf_hooks';

function parseArgs(argv) {
  const options = {
    baseUrl: process.env.BASE_URL || 'http://localhost:3001',
    total: 100,
    concurrency: 50,
    thresholdMs: 2000,
    facilityId: '1',
    date: '2026-12-20',
    sportId: '1',
    district: 'Thủ Đức',
    selfTest: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--self-test') options.selfTest = true;
    else if (arg === '--base-url' && argv[i + 1]) options.baseUrl = argv[++i];
    else if (arg === '--total' && argv[i + 1]) options.total = Number(argv[++i]);
    else if (arg === '--concurrency' && argv[i + 1]) options.concurrency = Number(argv[++i]);
    else if (arg === '--threshold-ms' && argv[i + 1]) options.thresholdMs = Number(argv[++i]);
    else if (arg === '--facility-id' && argv[i + 1]) options.facilityId = argv[++i];
    else if (arg === '--date' && argv[i + 1]) options.date = argv[++i];
    else if (arg === '--sport-id' && argv[i + 1]) options.sportId = argv[++i];
    else if (arg === '--district' && argv[i + 1]) options.district = argv[++i];
  }

  return options;
}

function computePercentile(sortedValues, percentile) {
  if (sortedValues.length === 0) return 0;
  const rank = Math.max(1, Math.ceil((percentile / 100) * sortedValues.length));
  return sortedValues[rank - 1];
}

async function runEndpointLoad({ caseId, label, url, total, concurrency, thresholdMs, validateBody }) {
  const durations = [];
  const errors = [];
  let issued = 0;

  async function worker() {
    while (true) {
      const current = issued;
      if (current >= total) return;
      issued += 1;

      const startedAt = performance.now();
      try {
        const response = await fetch(url, { headers: { Accept: 'application/json' } });
        const payload = await response.json().catch(() => null);
        const elapsed = performance.now() - startedAt;
        durations.push(elapsed);

        if (!response.ok || !validateBody(payload)) {
          errors.push(`HTTP ${response.status}`);
        }
      } catch (error) {
        const elapsed = performance.now() - startedAt;
        durations.push(elapsed);
        errors.push(error.message);
      }
    }
  }

  const workerCount = Math.min(concurrency, total);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const sorted = [...durations].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, item) => acc + item, 0);
  const p95 = computePercentile(sorted, 95);

  return {
    caseId,
    label,
    url,
    total,
    concurrency: workerCount,
    errorCount: errors.length,
    sampleError: errors[0] ?? null,
    minMs: Number((sorted[0] ?? 0).toFixed(2)),
    avgMs: Number((sorted.length ? sum / sorted.length : 0).toFixed(2)),
    p50Ms: Number(computePercentile(sorted, 50).toFixed(2)),
    p95Ms: Number(p95.toFixed(2)),
    maxMs: Number((sorted[sorted.length - 1] ?? 0).toFixed(2)),
    thresholdMs,
    passed: errors.length === 0 && p95 <= thresholdMs,
  };
}

async function startSelfTestServer() {
  const [{ createApp }, { createDiscoveryRouter }] = await Promise.all([
    import('../../src/api/src/app.js'),
    import('../../src/api/src/modules/discovery/discovery.routes.js'),
  ]);

  const mockRepository = {
    async listFilterMetadata() {
      return {
        sports: [{ id: 1, name: 'Badminton' }],
        amenities: [{ id: 1, name: 'Parking' }],
        districts: [{ district: 'Thủ Đức' }],
      };
    },
    async searchFacilities() {
      return {
        total: 1,
        rows: [
          {
            id: 1,
            name: 'CourtConnect Center',
            address: '100 Test St',
            district: 'Thủ Đức',
            sport_id: 1,
            sport_name: 'Badminton',
            amenities: ['Parking', 'Showers'],
            min_price: 100000,
            open_time: '06:00:00',
            close_time: '22:00:00',
          },
        ],
      };
    },
    async findFacilityById() {
      return {
        id: 1,
        name: 'CourtConnect Center',
        address: '100 Test St',
        district: 'Thủ Đức',
        description: 'Self-test fixture',
        sport_id: 1,
        sport_name: 'Badminton',
      };
    },
    async findFacilityRelations() {
      return {
        amenities: [{ id: 1, name: 'Parking' }],
        operatingHours: [{ day_of_week: 7, open_time: '06:00:00', close_time: '22:00:00' }],
        courts: [{ id: 1, name: 'Court 1', status: 'ACTIVE', current_price_per_slot: 100000 }],
      };
    },
    async facilityExists() {
      return true;
    },
    async findScheduleDayContext() {
      return {
        hours: { open_time: '06:00:00', close_time: '22:00:00' },
        courts: [
          { id: 1, name: 'Court 1' },
          { id: 2, name: 'Court 2' },
        ],
      };
    },
    async findActiveEntriesAndPrices() {
      return {
        entries: [],
        prices: [
          { court_id: 1, effective_from: '2026-01-01T00:00:00+07:00', amount_per_slot: 100000 },
          { court_id: 1, effective_from: '2026-12-20T18:30:00+07:00', amount_per_slot: 120000 },
          { court_id: 2, effective_from: '2026-01-01T00:00:00+07:00', amount_per_slot: 100000 },
        ],
      };
    },
  };

  const app = createApp({
    database: { query: async () => ({ rows: [] }) },
    routers: [createDiscoveryRouter({ repository: mockRepository })],
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${address.port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  let selfServer = null;

  try {
    let targetBaseUrl = options.baseUrl.replace(/\/+$/, '');
    if (options.selfTest) {
      selfServer = await startSelfTestServer();
      targetBaseUrl = selfServer.baseUrl;
      console.log(
        '[SELF-TEST MODE] Running against in-process Express server with mocked repository (harness verification only, not a PostgreSQL/demo NFR-06 claim).\n',
      );
    }

    const searchParams = new URLSearchParams({
      sportId: options.sportId,
      district: options.district,
    });
    const searchUrl = `${targetBaseUrl}/api/v1/facilities?${searchParams.toString()}`;
    const scheduleUrl = `${targetBaseUrl}/api/v1/facilities/${encodeURIComponent(options.facilityId)}/schedule?date=${encodeURIComponent(options.date)}`;

    const tc060 = await runEndpointLoad({
      caseId: 'TC-060',
      label: 'Facility Search (GET /api/v1/facilities)',
      url: searchUrl,
      total: options.total,
      concurrency: options.concurrency,
      thresholdMs: options.thresholdMs,
      validateBody: (body) => Boolean(body && Array.isArray(body.items) && typeof body.total === 'number'),
    });

    const tc061 = await runEndpointLoad({
      caseId: 'TC-061',
      label: 'Facility Availability (GET /api/v1/facilities/:id/schedule)',
      url: scheduleUrl,
      total: options.total,
      concurrency: options.concurrency,
      thresholdMs: options.thresholdMs,
      validateBody: (body) => Boolean(body && Array.isArray(body.courts) && typeof body.date === 'string'),
    });

    console.log('| Case ID | Endpoint | Requests | Concurrency | Errors | Min (ms) | Avg (ms) | P50 (ms) | P95 (ms) | Max (ms) | Threshold (ms) | Result |');
    console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const row of [tc060, tc061]) {
      console.log(
        `| ${row.caseId} | ${row.label} | ${row.total} | ${row.concurrency} | ${row.errorCount} | ${row.minMs} | ${row.avgMs} | ${row.p50Ms} | ${row.p95Ms} | ${row.maxMs} | <= ${row.thresholdMs} | ${row.passed ? 'PASS' : 'FAIL'} |`,
      );
      if (row.sampleError) {
        console.error(`${row.caseId} sample error: ${row.sampleError}`);
      }
    }

    if (!tc060.passed || !tc061.passed) {
      process.exitCode = 1;
    }
  } finally {
    if (selfServer) await selfServer.close();
  }
}

main();
