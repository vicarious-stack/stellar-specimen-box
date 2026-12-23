/**
 * Save one pinned page of public Testnet operations.
 *
 *   node scripts/capture-page.ts [cursor] [output file]
 *
 * The page is pinned by its paging cursor, so the same command returns the same
 * records until Testnet is reset.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HORIZON } from '../src/layouts.ts';
import { formatWithRecords, horizonJson, withoutLinks } from './horizon.ts';

const PINNED_CURSOR = '27501070733565952';

const cursor = process.argv[2] ?? PINNED_CURSOR;
const output = process.argv[3] ?? fileURLToPath(new URL('../data/public-page.json', import.meta.url));
const path = `/operations?cursor=${encodeURIComponent(cursor)}&order=asc&limit=200`;

const body = await horizonJson(path);
const records = body._embedded.records.map(withoutLinks);
writeFileSync(
  output,
  formatWithRecords(
    { network: 'Test SDF Network ; September 2015', source: `${HORIZON}${path}`, cursor, capturedAt: new Date().toISOString() },
    records,
  ),
);
console.log(`Saved ${records.length} records to ${output}`);
