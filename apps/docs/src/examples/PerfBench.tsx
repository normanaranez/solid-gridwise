import { createSignal, Show } from 'solid-js';
import { DataGrid, type DataGridRef } from '@gridwise/solid';
import { allPeople, type Person } from './mockApi';
import { personColumns } from './columns';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = allPeople();

interface Result {
  mountMs: number;
  fps: number;
  worstFrameMs: number;
}

// Mounts a 100k-row grid, then scrolls it programmatically for two seconds and
// measures frames. Numbers depend on your machine; compare runs, not absolutes.
export default function PerfBench() {
  let grid: DataGridRef<Person> | undefined;
  let mountMs = 0;
  const [mounted, setMounted] = createSignal(false);
  const [result, setResult] = createSignal<Result | null>(null);
  const [running, setRunning] = createSignal(false);

  const mount = () => {
    setResult(null);
    const start = performance.now();
    setMounted(true);
    requestAnimationFrame(() => requestAnimationFrame(() => (mountMs = performance.now() - start)));
  };

  const scroll = () => {
    setRunning(true);
    const frames: number[] = [];
    const start = performance.now();
    let last = start;
    let row = 0;
    const tick = (now: number) => {
      frames.push(now - last);
      last = now;
      row += 400;
      grid?.scrollToRow(row % data.length);
      if (now - start < 2000) requestAnimationFrame(tick);
      else {
        setRunning(false);
        setResult({
          mountMs: Math.round(mountMs),
          fps: Math.round((frames.length / (now - start)) * 1000),
          worstFrameMs: Math.round(Math.max(...frames.slice(1))),
        });
      }
    };
    requestAnimationFrame(tick);
  };

  const button = 'rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700';
  return (
    <div>
      <div class="mb-2 flex items-center gap-2">
        <button type="button" class={button} onClick={mount} disabled={mounted()}>
          1. Mount 100k rows
        </button>
        <button type="button" class={button} onClick={scroll} disabled={!mounted() || running()}>
          2. Scroll for 2 s
        </button>
        <Show when={result()}>
          {(r) => (
            <output class="text-sm">
              Mount {r().mountMs} ms · {r().fps} fps · worst frame {r().worstFrameMs} ms
            </output>
          )}
        </Show>
      </div>
      <Show when={mounted()}>
        <DataGrid ref={grid} columns={personColumns} data={data} getRowId={(r) => r.id} height={420} toolbarControls={allToolbarControls} sidebar={allSidebarTabs} />
      </Show>
    </div>
  );
}
