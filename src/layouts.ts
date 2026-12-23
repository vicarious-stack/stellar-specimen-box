/**
 * Group Stellar operation records by operation type and by observed field layout.
 *
 * A "layout" is the set of top-level field names present on a record (`_links`
 * excluded). Two records of the same type with different field sets are
 * different layouts: a native payment has no `asset_code`, a muxed recipient
 * adds `to_muxed`, and so on. Values are never compared, only presence.
 */

export const HORIZON = 'https://horizon-testnet.stellar.org';

export interface OperationRecord {
  id: string;
  type: string;
  [field: string]: unknown;
}

export interface Layout {
  /** Stable identifier: `<type>#<n>`, numbered in order of first appearance. */
  name: string;
  type: string;
  fields: string[];
  count: number;
  /** First record on the page that has this layout. */
  witness: OperationRecord;
  /** Fields this layout has that the type's first-seen layout lacks. */
  added: string[];
  /** Fields the type's first-seen layout has that this layout lacks. */
  removed: string[];
}

export interface TypeGroup {
  type: string;
  count: number;
  layouts: Layout[];
}

export interface Summary {
  records: number;
  types: TypeGroup[];
  layoutCount: number;
  /** Layouts that a one-record-per-type sample does not contain. */
  missedByOnePerType: Layout[];
}

export class PageError extends Error {}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Accepts a committed capture (`{records}`) or a raw Horizon page (`{_embedded:{records}}`). */
export function readRecords(page: unknown): OperationRecord[] {
  const embedded = isObject(page) && isObject(page['_embedded']) ? page['_embedded'] : page;
  const records = isObject(embedded) ? embedded['records'] : undefined;
  if (!Array.isArray(records) || records.length === 0) {
    throw new PageError('Expected a page with a non-empty "records" array.');
  }
  const seen = new Set<string>();
  return records.map((record: unknown, index) => {
    if (!isObject(record) || typeof record['type'] !== 'string' || typeof record['id'] !== 'string') {
      throw new PageError(`Record ${index} needs string "type" and "id" fields.`);
    }
    if (seen.has(record['id'])) throw new PageError(`Operation ${record['id']} appears twice.`);
    seen.add(record['id']);
    return record as OperationRecord;
  });
}

export function fieldsOf(record: OperationRecord): string[] {
  return Object.keys(record).filter((field) => field !== '_links').sort();
}

export function summarize(records: readonly OperationRecord[]): Summary {
  const groups = new Map<string, { count: number; layouts: Map<string, Layout> }>();
  for (const record of records) {
    let group = groups.get(record.type);
    if (!group) groups.set(record.type, (group = { count: 0, layouts: new Map() }));
    group.count += 1;

    const fields = fieldsOf(record);
    const key = fields.join(',');
    const existing = group.layouts.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const baseline = group.layouts.values().next().value?.fields ?? fields;
    group.layouts.set(key, {
      name: `${record.type}#${group.layouts.size + 1}`,
      type: record.type,
      fields,
      count: 1,
      witness: record,
      added: fields.filter((field) => !baseline.includes(field)),
      removed: baseline.filter((field) => !fields.includes(field)),
    });
  }

  const types = [...groups]
    .map(([type, group]) => ({ type, count: group.count, layouts: [...group.layouts.values()] }))
    .sort((a, b) => (a.type < b.type ? -1 : 1));

  return {
    records: records.length,
    types,
    layoutCount: types.reduce((sum, group) => sum + group.layouts.length, 0),
    missedByOnePerType: types.flatMap((group) => group.layouts.slice(1)),
  };
}

export function operationUrl(id: string): string {
  return `${HORIZON}/operations/${encodeURIComponent(id)}`;
}

/** Short plain-language label for how a layout differs from its type's first one. */
export function describeDifference(layout: Layout): string {
  const parts = [
    ...layout.added.map((field) => `+${field}`),
    ...layout.removed.map((field) => `-${field}`),
  ];
  return parts.length ? parts.join(' ') : 'first layout seen';
}
