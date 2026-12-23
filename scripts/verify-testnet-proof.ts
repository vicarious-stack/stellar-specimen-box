/**
 * Re-verify the committed Testnet proof. No key or account needed.
 *
 *   node scripts/verify-testnet-proof.ts             signatures, then live Horizon
 *   node scripts/verify-testnet-proof.ts --offline   signatures and records only
 *
 * Exit 0 verified, 1 the evidence disagrees, 2 Horizon could not answer
 * (offline, rate limited, or Testnet has been reset).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fieldsOf, readRecords, summarize } from '../src/layouts.ts';
import { HorizonError, horizonJson, withoutLinks } from './horizon.ts';
import { checkProofOffline, type Proof } from './proof.ts';

const load = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
const proof: Proof = load('project-proof.json');

async function checkLive(): Promise<void> {
  for (const saved of proof.transactions) {
    const live = await horizonJson(`/transactions/${saved.hash}`);
    assert.equal(live.successful, true, `${saved.hash}: not successful`);
    assert.equal(live.source_account, proof.account, `${saved.hash}: wrong source account`);
    assert.equal(live.ledger, saved.ledger, `${saved.hash}: ledger differs`);
    assert.equal(live.envelope_xdr, saved.envelopeXdr, `${saved.hash}: envelope differs`);

    const page = await horizonJson(`/transactions/${saved.hash}/operations?order=asc&limit=200`);
    const liveRecords = readRecords(page).map(withoutLinks);
    const savedRecords = proof.records.filter((record) => record['transaction_hash'] === saved.hash);
    assert.deepEqual(liveRecords, savedRecords, `${saved.hash}: operation records differ`);
    console.log(`verified  ledger ${saved.ledger}  ${saved.hash}  (${savedRecords.length} operations)`);
  }
}

/** The public page is other people's data: it is context, so a difference only warns. */
async function checkPublicPage(): Promise<void> {
  const saved = load('public-page.json');
  const url = new URL(saved.source);
  const live = readRecords(await horizonJson(url.pathname + url.search));
  const records = readRecords(saved);
  const same =
    live.length === records.length &&
    records.every((record, i) => record.id === live[i]?.id && fieldsOf(record).join() === fieldsOf(live[i]).join());
  console.log(
    same
      ? `public page still matches: ${records.length} operations, same ids and field layouts`
      : 'WARNING: the public page no longer matches the saved copy',
  );
}

try {
  checkProofOffline(proof);
  const summary = summarize(readRecords(proof));
  console.log(
    `signatures ok: ${proof.transactions.length} transactions signed by ${proof.account}\n` +
      `${summary.records} operations, ${summary.types.length} operation types, ${summary.layoutCount} field layouts`,
  );
  if (!process.argv.includes('--offline')) {
    await checkLive();
    await checkPublicPage();
  }
} catch (error) {
  const unavailable = error instanceof HorizonError || (error as Error).name === 'TimeoutError' || error instanceof TypeError;
  console.error(
    unavailable
      ? `Horizon could not answer (Testnet may have been reset): ${(error as Error).message}`
      : `VERIFICATION FAILED: ${(error as Error).message}`,
  );
  process.exitCode = unavailable ? 2 : 1;
}
