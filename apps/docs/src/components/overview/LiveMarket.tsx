import { createEffect, createMemo, createSignal, For, on, onCleanup, onMount, Show, type ParentProps } from 'solid-js';
import { DataGrid, type GridColumnDef, type GridRow, type ThemeOverrides } from '@gridwise/solid';
import { gridwiseTheme } from '../../brand/gridTheme';
import { useDocsSettings } from '../DocsSettings';
import { CELLS_PER_CHANGE, createQuotes, tick, type Quote } from './market';
import { allSidebarTabs, allToolbarControls } from '../../examples/toolbar';

const ROW_OPTIONS = [1_000, 10_000, 100_000] as const;
/** Row changes per second. Each changed row updates 6 cells. */
const SPEED_OPTIONS = [200, 1_000, 2_000, 5_000, 10_000] as const;
const TICK_MS = 100;
const FLASH_MS = 700;

const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat('en-US');

/** A number that flashes mint (up) or blue (down) for a moment when its row ticks. */
function Flash(props: ParentProps<{ row: GridRow<Quote> }>) {
  let el!: HTMLSpanElement;
  const at = createMemo(() => props.row.original.at);
  // Deferred: no flash on first mount, so rows scrolling into view stay calm.
  createEffect(
    on(
      at,
      () => {
        const { dir } = props.row.original;
        if (dir === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const tone = dir > 0 ? 'up' : 'down';
        el.animate([{ backgroundColor: `var(--ov-${tone}-wash)`, color: `var(--ov-${tone})` }, {}], { duration: FLASH_MS, easing: 'ease-out' });
      },
      { defer: true },
    ),
  );
  return (
    <span ref={el} class="ov-flash">
      {props.children}
    </span>
  );
}

const SPARK_WIDTH = 96;
const SPARK_HEIGHT = 22;

function sparkPoints(values: number[]): string {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  return values
    .map((v, i) => `${((i / (values.length - 1)) * SPARK_WIDTH).toFixed(1)},${(SPARK_HEIGHT - 2 - ((v - min) / span) * (SPARK_HEIGHT - 4)).toFixed(1)}`)
    .join(' ');
}

function Sparkline(props: { values: number[]; up: boolean }) {
  return (
    <Show when={props.values.length >= 2}>
      <svg width={SPARK_WIDTH} height={SPARK_HEIGHT} viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`} aria-hidden="true" class={props.up ? 'ov-up' : 'ov-down'}>
        <polyline points={sparkPoints(props.values)} fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" />
      </svg>
    </Show>
  );
}

const columns: GridColumnDef<Quote>[] = [
  {
    accessorKey: 'symbol',
    header: 'Symbol',
    size: 96,
    cell: ({ getValue }) => <span class="font-semibold">{getValue() as string}</span>,
  },
  { accessorKey: 'name', header: 'Company', size: 150 },
  { accessorKey: 'sector', header: 'Sector', size: 110, meta: { filterType: 'set' } },
  {
    accessorKey: 'price',
    header: 'Price',
    size: 104,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => <Flash row={row}>{money.format(row.original.price)}</Flash>,
  },
  {
    accessorKey: 'change',
    header: 'Change',
    size: 100,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => {
      const up = () => row.original.change >= 0;
      return (
        <span class={up() ? 'ov-up' : 'ov-down'}>
          <span aria-hidden="true">{up() ? '▲ ' : '▼ '}</span>
          {money.format(Math.abs(row.original.change))}
          <span class="sr-only">{up() ? ' up' : ' down'}</span>
        </span>
      );
    },
  },
  {
    accessorKey: 'changePct',
    header: 'Change %',
    size: 104,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => pct.format(v as number) },
    cell: ({ row }) => (
      <span class={`ov-pill ${row.original.changePct >= 0 ? 'ov-pill-up' : 'ov-pill-down'}`}>{pct.format(row.original.changePct)}</span>
    ),
  },
  {
    id: 'trend',
    header: 'Trend',
    size: 110,
    accessorFn: (q) => q.history,
    meta: { sortable: false, filterable: false, exportable: false, align: 'center' },
    cell: ({ row }) => <Sparkline values={row.original.history} up={row.original.change >= 0} />,
  },
  {
    accessorKey: 'bid',
    header: 'Bid',
    size: 88,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => <Flash row={row}>{money.format(row.original.bid)}</Flash>,
  },
  {
    accessorKey: 'ask',
    header: 'Ask',
    size: 88,
    meta: { dataType: 'number', filterType: 'number' },
    cell: ({ row }) => <Flash row={row}>{money.format(row.original.ask)}</Flash>,
  },
  {
    accessorKey: 'volume',
    header: 'Volume',
    size: 92,
    meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => compact.format(v as number) },
  },
];

/** The brand grid theme with a softer radius for the hero frame. */
const marketTheme: ThemeOverrides = {
  ...gridwiseTheme,
  name: 'overview-market',
  light: { ...gridwiseTheme.light, radius: '14px' },
  dark: { ...gridwiseTheme.dark, radius: '14px' },
};

interface Stats {
  cellsPerSec: number;
  fps: number;
  renderMs: number;
}

const initialConfig = { columnPinning: { left: ['symbol'], right: [] } };

export function LiveMarket() {
  const settings = useDocsSettings();
  const [rowCount, setRowCount] = createSignal<(typeof ROW_OPTIONS)[number]>(10_000);
  const [speed, setSpeed] = createSignal<(typeof SPEED_OPTIONS)[number]>(2_000);
  const [paused, setPaused] = createSignal(false);
  const [visible, setVisible] = createSignal(true);
  const [quotes, setQuotes] = createSignal(createQuotes(10_000));
  const [stats, setStats] = createSignal<Stats>({ cellsPerSec: 0, fps: 0, renderMs: 0 });
  let root!: HTMLElement;

  // Measurements, plain variables because nothing shows them directly.
  let renderTimes: number[] = [];
  let cellsThisSecond = 0;

  // Don't burn CPU while the demo is scrolled away or the tab is hidden.
  onMount(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting));
    io.observe(root);
    onCleanup(() => io.disconnect());
  });

  const running = createMemo(() => !paused() && visible());

  createEffect(() => {
    if (!running()) return;
    const changes = Math.max(1, Math.round((speed() * TICK_MS) / 1000));
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const now = performance.now();
      cellsThisSecond += changes * CELLS_PER_CHANGE;
      setQuotes((q) => tick(q, changes, now));
      // Setting the signal updates the grid's DOM before it returns: that's the render cost of one tick.
      renderTimes.push(performance.now() - now);
    }, TICK_MS);
    onCleanup(() => window.clearInterval(id));
  });

  // Frames per second, measured with requestAnimationFrame; stats refresh once a second.
  onMount(() => {
    let frames = 0;
    let last = performance.now();
    let raf = requestAnimationFrame(function loop(now) {
      frames++;
      if (now - last >= 1000) {
        const renderMs = renderTimes.length ? renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length : 0;
        const secs = (now - last) / 1000;
        setStats({ cellsPerSec: Math.round(cellsThisSecond / secs), fps: Math.round(frames / secs), renderMs });
        frames = 0;
        last = now;
        renderTimes = [];
        cellsThisSecond = 0;
      }
      raf = requestAnimationFrame(loop);
    });
    onCleanup(() => cancelAnimationFrame(raf));
  });

  return (
    <section ref={root} aria-label="Live demo" class="ov-live">
      <div class="ov-live-bar">
        <div class="ov-controls">
          <fieldset class="ov-segmented">
            <legend class="ov-control-label">Rows</legend>
            <For each={ROW_OPTIONS}>
              {(n) => (
                <label>
                  <input
                    type="radio"
                    name="ov-rows"
                    value={n}
                    checked={rowCount() === n}
                    onChange={() => {
                      setRowCount(n);
                      setQuotes(createQuotes(n));
                    }}
                  />
                  <span>{compact.format(n)}</span>
                </label>
              )}
            </For>
          </fieldset>
          <label class="ov-select">
            <span class="ov-control-label">Row updates</span>
            <select onChange={(e) => setSpeed(Number(e.currentTarget.value) as (typeof SPEED_OPTIONS)[number])}>
              <For each={SPEED_OPTIONS}>
                {(s) => (
                  <option value={s} selected={speed() === s}>
                    {whole.format(s)} / sec
                  </option>
                )}
              </For>
            </select>
          </label>
          <button type="button" class="ov-button" aria-pressed={paused()} onClick={() => setPaused((p) => !p)}>
            {paused() ? 'Resume' : 'Pause'}
          </button>
        </div>
        <dl class="ov-stats" aria-live="off">
          <div>
            <dt>Cell updates / sec</dt>
            <dd>{running() ? whole.format(stats().cellsPerSec) : '0'}</dd>
          </div>
          <div>
            <dt>Frames / sec</dt>
            <dd>{stats().fps}</dd>
          </div>
          <div>
            <dt>Render per update</dt>
            <dd>{running() && stats().renderMs ? `${stats().renderMs.toFixed(1)} ms` : '–'}</dd>
          </div>
        </dl>
      </div>
      <DataGrid
        toolbarControls={allToolbarControls}
        sidebar={allSidebarTabs}
        columns={columns}
        data={quotes()}
        getRowId={(q) => q.id}
        theme={marketTheme}
        colorMode={settings.colorMode}
        initialConfig={initialConfig}
        classNames={{ root: 'ov-live-grid tabular-nums' }}
        height={520}
        aria-label="Live market prices (mock data)"
      />
      <p class="ov-footnote">
        Mock prices, generated in your browser. Sort, filter, resize or scroll while it runs: the numbers above are measured live on your
        machine.
      </p>
    </section>
  );
}
