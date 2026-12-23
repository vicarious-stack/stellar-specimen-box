import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

function run(...args: string[]) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  return { status: result.status, out: result.stdout, err: result.stderr };
}

test('summary and witnesses run offline against the committed page', () => {
  const summary = run();
  assert.equal(summary.status, 0, summary.err);
  assert.match(summary.out, /200 records, 13 operation types, 18 field layouts\./);
  assert.match(summary.out, /would miss 5 layouts/);

  const witnesses = run('witnesses', '--type', 'payment', '--json');
  assert.equal(witnesses.status, 0, witnesses.err);
  const fixtures = JSON.parse(witnesses.out);
  assert.equal(fixtures.length, 4);
  assert.ok(fixtures.every((f: any) => f.record.type === 'payment' && f.source.endsWith(f.record.id)));
});

test('another saved page can be analyzed, and bad input exits 2', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'specimen-box-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const page = join(folder, 'page.json');
  writeFileSync(page, JSON.stringify({ _embedded: { records: [{ id: '1', type: 'inflation' }] } }));
  assert.match(run('--page', page).out, /1 records, 1 operation types, 1 field layouts/);

  writeFileSync(page, '{');
  for (const args of [['--page', page], ['--page', join(folder, 'missing')], ['bogus'], ['--nope'], ['--type', 'nothing']]) {
    assert.equal(run(...args).status, 2, args.join(' '));
  }
});
