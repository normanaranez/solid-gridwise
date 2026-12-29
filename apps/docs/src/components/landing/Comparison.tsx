import { For, type JSX } from 'solid-js';
import { Reveal } from './Reveal';

/*
 * Every competitor cell was checked against that project's own docs on 2026-12-11 (sources below).
 * GridWise cells describe what the library ships today; "Not yet" means typed in the API but not built.
 * Rows where a competitor fact could not be confirmed were left out. React's table also has MUI X, which
 * only works with React.
 */
type Cell = { v: 'yes' } | { v: 'paid'; tier: string } | { v: 'partial'; note: string } | { v: 'logic' } | { v: 'no'; note?: string };

const yes: Cell = { v: 'yes' };
const logic: Cell = { v: 'logic' };
const paid = (tier: string): Cell => ({ v: 'paid', tier });
const partial = (note: string): Cell => ({ v: 'partial', note });

const PRODUCTS = ['GridWise', 'AG Grid Community', 'TanStack Table'] as const;

const ROWS: { feature: string; cells: [Cell, Cell, Cell] }[] = [
  { feature: 'Row virtualization', cells: [yes, yes, logic] },
  { feature: 'Column virtualization', cells: [yes, yes, logic] },
  { feature: 'Multi-column sorting', cells: [yes, yes, logic] },
  { feature: 'Set (checkbox list) filters', cells: [yes, paid('Enterprise'), logic] },
  { feature: 'Multi-row checkbox selection', cells: [yes, yes, logic] },
  { feature: 'Drag-and-drop column reordering', cells: [yes, yes, logic] },
  { feature: 'Column pinning', cells: [yes, yes, logic] },
  { feature: 'Grouped column headers', cells: [yes, yes, logic] },
  { feature: 'Row grouping & aggregation', cells: [yes, paid('Enterprise'), logic] },
  { feature: 'Tree data', cells: [yes, paid('Enterprise'), logic] },
  { feature: 'CSV export', cells: [yes, yes, { v: 'no' }] },
  { feature: 'Excel (.xlsx) export', cells: [yes, paid('Enterprise'), { v: 'no' }] },
  { feature: 'Cell range selection + copy', cells: [yes, paid('Enterprise'), partial('Range logic; you write the clipboard code')] },
  { feature: 'Right-to-left layouts', cells: [yes, yes, partial('RTL-aware pinning and resizing')] },
  { feature: 'Cell editing', cells: [yes, yes, { v: 'no' }] },
  { feature: 'Master-detail rows', cells: [yes, paid('Enterprise'), logic] },
  { feature: 'Free-tier license', cells: [{ v: 'partial', note: 'MIT' }, { v: 'partial', note: 'MIT' }, { v: 'partial', note: 'MIT' }] },
];

const SOURCES = [
  ['AG Grid: Community vs Enterprise', 'https://www.ag-grid.com/react-data-grid/community-vs-enterprise/'],
  ['AG Grid: row sorting', 'https://www.ag-grid.com/react-data-grid/row-sorting/'],
  ['AG Grid: filtering', 'https://www.ag-grid.com/react-data-grid/filtering/'],
  ['AG Grid: CSV export', 'https://www.ag-grid.com/react-data-grid/csv-export/'],
  ['AG Grid: RTL', 'https://www.ag-grid.com/react-data-grid/rtl/'],
  ['TanStack Table: overview', 'https://tanstack.com/table/latest/docs/overview'],
  ['TanStack Table: cell selection', 'https://tanstack.com/table/latest/docs/framework/react/guide/cell-selection'],
] as const;

const Check = () => (
  <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" class="text-gw-blue-700 dark:text-gw-mint-400">
    <circle cx="8" cy="8" r="7.25" fill="currentColor" opacity="0.18" />
    <path d="M4.75 8.25 7 10.5l4.25-4.75" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
);

function CellView(props: { cell: Cell }): JSX.Element {
  // The table never changes, so reading the cell once is enough.
  const cell = props.cell;
  switch (cell.v) {
    case 'yes':
      return (
        <span class="inline-flex items-center gap-1.5">
          <Check />
          <span class="sr-only">Yes</span>
        </span>
      );
    case 'paid':
      return <span class="rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-fg-muted">{cell.tier}</span>;
    case 'partial':
      return <span class="text-xs">{cell.note}</span>;
    case 'logic':
      return <span class="text-xs text-fg-muted">Logic only</span>;
    case 'no':
      return <span class="text-xs text-fg-muted">{cell.note ?? 'No'}</span>;
  }
}

export function Comparison() {
  return (
    <section class="ov-section" aria-labelledby="compare">
      <div class="ov-container">
        <Reveal class="mx-auto max-w-2xl text-center">
          <p class="ov-eyebrow">How it compares</p>
          <h2 id="compare" class="ov-h2 mt-3">
            The features other grids <span class="gw-gradient-text">charge for</span>
          </h2>
          <p class="ov-lead mt-4">
            Free tiers only. A tier name means the feature needs that paid plan; "logic only" means you build the UI yourself.
          </p>
        </Reveal>
        {/* relative: the screen-reader-only labels are absolutely positioned and must stay inside the scroll box. */}
        <Reveal class="gw-card relative mt-12 overflow-x-auto">
          <table class="w-full min-w-[46rem] border-collapse text-sm">
            <caption class="sr-only">Feature comparison of GridWise and the free tiers of other data grids</caption>
            <thead>
              <tr class="border-b border-line">
                <th scope="col" class="px-5 py-4 text-start font-semibold text-fg-muted">
                  Feature
                </th>
                <For each={PRODUCTS}>
                  {(p, n) => (
                    <th
                      scope="col"
                      class={`px-4 py-4 text-start font-display font-bold ${n() === 0 ? 'bg-gw-blue-500/10 text-heading' : 'text-heading'}`}
                    >
                      {n() === 0 ? <span class="gw-gradient-text">{p}</span> : p}
                    </th>
                  )}
                </For>
              </tr>
            </thead>
            <tbody>
              <For each={ROWS}>
                {(row) => (
                  <tr class="border-b border-line last:border-0 hover:bg-hover">
                    <th scope="row" class="px-5 py-3 text-start font-medium text-heading">
                      {row.feature}
                    </th>
                    <For each={row.cells}>
                      {(c, n) => (
                        <td class={`px-4 py-3 align-middle ${n() === 0 ? 'bg-gw-blue-500/10' : ''}`}>
                          <CellView cell={c} />
                        </td>
                      )}
                    </For>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </Reveal>
        <details class="mt-5 text-sm text-fg-muted">
          <summary class="cursor-pointer font-medium text-heading">Sources (checked 11 December 2026)</summary>
          <ul class="mt-3 grid gap-1.5 sm:grid-cols-2">
            <For each={SOURCES}>
              {([label, href]) => (
                <li>
                  <a href={href} target="_blank" rel="noreferrer" class="text-link underline-offset-2 hover:underline">
                    {label}
                  </a>
                </li>
              )}
            </For>
          </ul>
          <p class="mt-3">
            Spot something out of date?{' '}
            <a href="https://github.com/normanaranez/solid-gridwise/issues/new" target="_blank" rel="noreferrer" class="text-link underline">
              Open an issue
            </a>{' '}
            and it will be fixed.
          </p>
        </details>
      </div>
    </section>
  );
}
