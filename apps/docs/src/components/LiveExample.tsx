import { createSignal, For, Show, type Component } from 'solid-js';
import { CodeBlock } from './CodeBlock';
import { ExampleFrame } from './DocsSettings';

/** A runnable example with its exact source code (imported with `?raw`). */
export function LiveExample(props: { component: Component; source: string; title?: string; file?: string }) {
  const [tab, setTab] = createSignal<'preview' | 'code'>('preview');
  const id = () => props.title?.toLowerCase().replace(/\W+/g, '-');
  return (
    <section class="not-prose gw-card my-8 overflow-hidden" aria-labelledby={id()}>
      <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <div class="flex items-baseline gap-2">
          <h3 id={id()} class="text-sm font-bold text-heading">
            {props.title ?? 'Example'}
          </h3>
          <Show when={props.file}>
            <span class="font-mono text-xs text-fg-muted">{props.file}</span>
          </Show>
        </div>
        <div role="tablist" aria-label="Example view" class="flex gap-1 rounded-[var(--radius-control)] border border-line p-0.5 text-xs">
          <For each={['preview', 'code'] as const}>
            {(t) => (
              <button
                role="tab"
                type="button"
                aria-selected={tab() === t}
                onClick={() => setTab(t)}
                class={`rounded-md px-3 py-1 font-medium capitalize transition-colors ${tab() === t ? 'bg-gw-blue-600 text-white' : 'text-fg-muted hover:text-heading'}`}
              >
                {t}
              </button>
            )}
          </For>
        </div>
      </div>
      <Show
        when={tab() === 'preview'}
        fallback={
          <div class="px-4">
            <CodeBlock code={props.source} />
          </div>
        }
      >
        <div class="bg-page p-3 sm:p-4">
          <ExampleFrame>
            <props.component />
          </ExampleFrame>
        </div>
      </Show>
    </section>
  );
}
