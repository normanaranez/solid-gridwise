import { createMemo, For, type Accessor, type JSX } from 'solid-js';

/** `<For>` over objects that are replaced when anything about them changes, keyed by their id (docs/DECISIONS.md S6). */
export function ById<T extends { id: string }>(props: { each: readonly T[]; children: (item: Accessor<T>, id: string) => JSX.Element }) {
  const byId = createMemo(() => new Map(props.each.map((item) => [item.id, item])));
  const ids = createMemo(() => props.each.map((item) => item.id));
  return (
    <For each={ids()}>
      {(id) => {
        // An item can leave the list just before its element goes: keep the last one until then.
        const item = createMemo<T>((previous) => byId().get(id) ?? previous, byId().get(id)!);
        return props.children(item, id);
      }}
    </For>
  );
}
