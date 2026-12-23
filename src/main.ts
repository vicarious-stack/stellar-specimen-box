import publicPageUrl from '../data/public-page.json?url';
import projectPageUrl from '../data/project-proof.json?url';
import { describeDifference, operationUrl, readRecords, summarize, type Layout, type Summary } from './layouts.ts';

const sources = { public: publicPageUrl, project: projectPageUrl };

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function byId(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node;
}

function witnessLink(layout: Layout): HTMLAnchorElement {
  const link = element('a', `operation ${layout.witness.id}`);
  link.href = operationUrl(layout.witness.id);
  link.rel = 'noreferrer';
  link.target = '_blank';
  return link;
}

function card(layout: Layout, index: number): HTMLElement {
  const node = element('article', undefined, index === 0 ? 'card' : 'card missed');
  node.append(
    element('h3', layout.name),
    element('p', index === 0 ? 'One per type keeps this one.' : 'One per type misses this one.', 'verdict'),
    element('p', describeDifference(layout), 'difference'),
  );
  const list = element('dl');
  for (const field of ['asset_type', 'asset_code', 'amount', 'to_muxed_id']) {
    const value = layout.witness[field];
    if (typeof value === 'string') list.append(element('dt', field), element('dd', value));
  }
  node.append(list, witnessLink(layout));
  return node;
}

function row(layout: Layout): HTMLTableRowElement {
  const tr = element('tr');
  const witness = element('td');
  witness.append(witnessLink(layout));
  tr.append(
    element('th', layout.name),
    element('td', String(layout.count)),
    element('td', describeDifference(layout)),
    witness,
  );
  tr.firstElementChild?.setAttribute('scope', 'row');
  return tr;
}

function render(summary: Summary): void {
  const stats: [string, number][] = [
    ['records', summary.records],
    ['operation types', summary.types.length],
    ['field layouts', summary.layoutCount],
    ['missed by one per type', summary.missedByOnePerType.length],
  ];
  byId('stats').replaceChildren(
    ...stats.map(([label, value]) => {
      const group = element('div');
      group.append(element('dt', label), element('dd', String(value)));
      return group;
    }),
  );

  const payments = summary.types.find((group) => group.type === 'payment')?.layouts ?? [];
  byId('payments-note').textContent = payments.length
    ? `One record per type keeps 1 payment. These records contain ${payments.length} payment layouts.`
    : 'There are no payments in these records.';
  byId('payments').replaceChildren(...payments.map(card));
  byId('rows').replaceChildren(...summary.types.flatMap((group) => group.layouts.map(row)));
}

let latest = 0;

async function show(source: keyof typeof sources): Promise<void> {
  const request = ++latest;
  const status = byId('status');
  const report = byId('report');
  status.textContent = 'Loading…';
  report.hidden = true;
  try {
    const response = await fetch(sources[source]);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const summary = summarize(readRecords(await response.json()));
    if (request !== latest) return;
    render(summary);
    report.hidden = false;
    status.textContent = `${summary.records} saved records, ${summary.layoutCount} layouts.`;
  } catch (error) {
    if (request === latest) status.textContent = `Could not read the saved records: ${(error as Error).message}`;
  }
}

byId('source').addEventListener('change', (event) => {
  const value = (event.target as HTMLInputElement).value;
  if (value === 'public' || value === 'project') void show(value);
});

void show('public');
