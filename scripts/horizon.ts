import { HORIZON } from '../src/layouts.ts';

export async function horizonJson(path: string): Promise<any> {
  const response = await fetch(`${HORIZON}${path}`, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new HorizonError(response.status, path);
  return response.json();
}

export class HorizonError extends Error {
  readonly status: number;
  constructor(status: number, path: string) {
    super(`Horizon returned ${status} for ${path}`);
    this.status = status;
  }
}

/** `_links` holds derived URLs only; everything else is kept exactly as served. */
export function withoutLinks(record: Record<string, unknown>): Record<string, unknown> {
  const { _links, ...rest } = record;
  return rest;
}

/** One record per line keeps committed captures diffable. */
export function formatWithRecords(header: Record<string, unknown>, records: unknown[]): string {
  const head = JSON.stringify(header, null, 2).slice(0, -2);
  return `${head},\n  "records": [\n${records.map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]\n}\n`;
}
