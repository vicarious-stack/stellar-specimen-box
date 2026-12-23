import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkProofOffline, type Proof } from '../scripts/proof.ts';
import { readRecords, summarize } from '../src/layouts.ts';

const load = (): Proof => JSON.parse(readFileSync(new URL('../data/project-proof.json', import.meta.url), 'utf8'));

test('committed proof is signed by the project account and matches its records', () => {
  checkProofOffline(load());
});

test('the project transactions cover all four payment layouts', () => {
  const summary = summarize(readRecords(load()));
  assert.equal(summary.types.find((group) => group.type === 'payment')?.layouts.length, 4);
  assert.ok(summary.types.length >= 7);
});

test('tampered evidence is refused', () => {
  const wrongHash = load();
  wrongHash.transactions[0]!.hash = '0'.repeat(64);
  assert.throws(() => checkProofOffline(wrongHash), /hash differs/);

  const wrongRecords = load();
  wrongRecords.records.pop();
  assert.throws(() => checkProofOffline(wrongRecords), /do not match/);

  const wrongAccount = load();
  wrongAccount.account = wrongAccount.destination;
  assert.throws(() => checkProofOffline(wrongAccount));
});
