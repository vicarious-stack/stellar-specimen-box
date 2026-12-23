#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { describeDifference, operationUrl, readRecords, summarize, type Summary } from './layouts.ts';

const USAGE = `Specimen Box: one witness per observed Stellar operation layout.

  node src/cli.ts [summary]              counts by operation type and layout
  node src/cli.ts witnesses [--type T]   one source-linked record per layout
  node src/cli.ts witnesses --json       the same records as JSON test fixtures

Options:
  --page FILE   analyze another saved page (default: data/public-page.json)
  --type T      only one operation type, for example payment
  --json        print machine-readable JSON
`;

const DEFAULT_PAGE = fileURLToPath(new URL('../data/public-page.json', import.meta.url));

function summaryText(summary: Summary): string {
  const width = Math.max(...summary.types.map((group) => group.type.length), 'operation type'.length);
  const rows = summary.types.map(
    (group) => `${group.type.padEnd(width)}  ${String(group.count).padStart(7)}  ${String(group.layouts.length).padStart(7)}`,
  );
  return [
    `${'operation type'.padEnd(width)}  records  layouts`,
    ...rows,
    '',
    `${summary.records} records, ${summary.types.length} operation types, ${summary.layoutCount} field layouts.`,
    `One record per type would miss ${summary.missedByOnePerType.length} layouts.`,
  ].join('\n');
}

function witnessText(summary: Summary): string {
  return summary.types
    .flatMap((group) => group.layouts)
    .map((layout) =>
      [
        `${layout.name}  (${layout.count} record${layout.count === 1 ? '' : 's'})  ${describeDifference(layout)}`,
        `  ${operationUrl(layout.witness.id)}`,
      ].join('\n'),
    )
    .join('\n');
}

export function run(argv: string[]): { code: number; out: string; err: string } {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        page: { type: 'string' },
        type: { type: 'string' },
        json: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
    if (values.help) return { code: 0, out: USAGE, err: '' };
    const [command = 'summary', ...extra] = positionals;
    if (extra.length || (command !== 'summary' && command !== 'witnesses')) {
      return { code: 2, out: '', err: USAGE };
    }

    let records = readRecords(JSON.parse(readFileSync(values.page ?? DEFAULT_PAGE, 'utf8')));
    if (values.type !== undefined) {
      records = records.filter((record) => record.type === values.type);
      if (!records.length) return { code: 2, out: '', err: `No records of type "${values.type}" on this page.` };
    }
    const summary = summarize(records);

    let out: string;
    if (command === 'summary') {
      out = values.json
        ? JSON.stringify(
            {
              records: summary.records,
              types: summary.types.map((group) => ({ type: group.type, records: group.count, layouts: group.layouts.length })),
              layouts: summary.layoutCount,
              missedByOnePerType: summary.missedByOnePerType.map((layout) => layout.name),
            },
            null,
            2,
          )
        : summaryText(summary);
    } else {
      out = values.json
        ? JSON.stringify(
            summary.types.flatMap((group) => group.layouts).map((layout) => ({
              layout: layout.name,
              fields: layout.fields,
              source: operationUrl(layout.witness.id),
              record: layout.witness,
            })),
            null,
            2,
          )
        : witnessText(summary);
    }
    return { code: 0, out, err: '' };
  } catch (error) {
    return { code: 2, out: '', err: `Cannot analyze page: ${(error as Error).message}` };
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { code, out, err } = run(process.argv.slice(2));
  if (out) process.stdout.write(`${out}\n`);
  if (err) process.stderr.write(`${err}\n`);
  process.exitCode = code;
}
