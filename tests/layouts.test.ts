import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { describeDifference, fieldsOf, readRecords, summarize } from '../src/layouts.ts';

const native = { id: '1', type: 'payment', asset_type: 'native', from: 'G1', to: 'G2', amount: '1' };
const issued = { ...native, id: '2', asset_type: 'credit_alphanum4', asset_code: 'ABC', asset_issuer: 'G3' };
const muxed = { ...native, id: '3', to_muxed: 'M1', to_muxed_id: '7' };
const data = { id: '4', type: 'manage_data', name: 'n', value: 'dg==' };

test('field presence separates layouts; values do not', () => {
  const other = { ...native, id: '5', amount: '900', from: 'G9', _links: { self: {} } };
  const summary = summarize(readRecords({ records: [native, issued, muxed, data, other] }));
  assert.equal(summary.records, 5);
  assert.equal(summary.layoutCount, 4);
  const payment = summary.types.find((group) => group.type === 'payment');
  assert.deepEqual(payment?.layouts.map((l) => [l.name, l.count]), [['payment#1', 2], ['payment#2', 1], ['payment#3', 1]]);
  assert.deepEqual(summary.missedByOnePerType.map((l) => l.name), ['payment#2', 'payment#3']);
});

test('witness is the first record with the layout and the difference is named', () => {
  const [first, second, third] = summarize([native, issued, muxed]).types[0]!.layouts;
  assert.equal(first!.witness.id, '1');
  assert.equal(describeDifference(first!), 'first layout seen');
  assert.equal(describeDifference(second!), '+asset_code +asset_issuer');
  assert.equal(describeDifference(third!), '+to_muxed +to_muxed_id');
  assert.equal(describeDifference(summarize([issued, native]).types[0]!.layouts[1]!), '-asset_code -asset_issuer');
});

test('_links is not part of a layout', () => {
  assert.deepEqual(fieldsOf({ id: '1', type: 't', _links: {} }), ['id', 'type']);
});

test('raw Horizon pages are accepted; malformed pages are refused', () => {
  assert.equal(readRecords({ _embedded: { records: [native] } }).length, 1);
  for (const page of [null, [], {}, { records: [] }, { records: [{ type: 'payment' }] }, { records: [{ ...native, id: 1 }] }]) {
    assert.throws(() => readRecords(page));
  }
  assert.throws(() => readRecords({ records: [native, native] }), /twice/);
});

test('the committed public page has the counts the README states', () => {
  const page = JSON.parse(readFileSync(new URL('../data/public-page.json', import.meta.url), 'utf8'));
  const summary = summarize(readRecords(page));
  assert.equal(summary.records, 200);
  assert.equal(summary.types.length, 13);
  assert.equal(summary.layoutCount, 18);
  assert.equal(summary.missedByOnePerType.length, 5);
  assert.equal(summary.types.find((group) => group.type === 'payment')?.layouts.length, 4);
});
