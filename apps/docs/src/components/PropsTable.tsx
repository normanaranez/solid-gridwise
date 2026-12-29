import { For, Show } from 'solid-js';
import api from '../generated/api.json';

type Api = Record<string, { description: string; members: { name: string; type: string; optional: boolean; description: string; defaultValue?: string }[] }>;
const data = api as Api;

/**
 * Props/fields table generated from the library's TypeScript types
 * (`pnpm --filter docs api` regenerates it).
 */
export function PropsTable(props: { of: string; only?: string[]; exclude?: string[] }) {
  const members = () => {
    const all = data[props.of]?.members ?? [];
    const { only, exclude } = props;
    const chosen = only ? only.flatMap((n) => all.find((m) => m.name === n) ?? []) : all;
    return exclude ? chosen.filter((m) => !exclude.includes(m.name)) : chosen;
  };
  return (
    <Show when={data[props.of]} fallback={<p class="text-rose-600">Unknown type “{props.of}”.</p>}>
      <div class="not-prose my-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table class="w-full text-sm">
          <caption class="sr-only">{props.of}</caption>
          <thead class="bg-zinc-50 text-start dark:bg-zinc-900">
            <tr>
              <th scope="col" class="px-3 py-2 text-start font-semibold">Name</th>
              <th scope="col" class="px-3 py-2 text-start font-semibold">Type</th>
              <th scope="col" class="px-3 py-2 text-start font-semibold">Description</th>
            </tr>
          </thead>
          <tbody>
            <For each={members()}>
              {(m) => (
                <tr class="border-t border-zinc-200 align-top dark:border-zinc-800">
                  <td class="px-3 py-2 font-mono text-xs whitespace-nowrap">
                    {m.name}
                    {m.optional ? '' : <span class="text-rose-600" title="required"> *</span>}
                  </td>
                  <td class="max-w-xs px-3 py-2 font-mono text-xs break-words text-zinc-600 dark:text-zinc-400">{m.type}</td>
                  <td class="px-3 py-2">
                    {m.description || <span class="text-zinc-400">—</span>}
                    {m.defaultValue ? <div class="mt-1 text-xs text-zinc-500">Default: <code>{m.defaultValue}</code></div> : null}
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </Show>
  );
}
