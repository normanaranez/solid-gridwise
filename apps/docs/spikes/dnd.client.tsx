// Column drag with @dnd-kit/solid by mouse and keyboard, under the grid's rules (docs/DECISIONS.md S12). The page
// records what dnd-kit did, so each rule can fail on its own.
import { closestCenter } from '@dnd-kit/collision';
import { RestrictToHorizontalAxis } from '@dnd-kit/abstract/modifiers';
import { PointerActivationConstraints, type DragEndEvent } from '@dnd-kit/dom';
import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';
import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/solid';
import { useSortable } from '@dnd-kit/solid/sortable';
import { createSignal, For } from 'solid-js';
import { render } from 'solid-js/web';
import './spikes.css';

const sensors = [
  PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 6 })] }),
  KeyboardSensor.configure({
    keyboardCodes: {
      start: ['Space'],
      cancel: ['Escape'],
      end: ['Space', 'Enter'],
      up: ['ArrowUp'],
      down: ['ArrowDown'],
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
    },
  }),
];

function Header(props: { id: string; index: number; parentId: string; onSort: (id: string) => void }) {
  const sortable = useSortable({
    get id() {
      return props.id;
    },
    get index() {
      return props.index;
    },
    get group() {
      return props.parentId;
    },
    get data() {
      return { parentId: props.parentId };
    },
    get accept() {
      const parentId = props.parentId;
      return (source: { data: unknown }) => (source.data as { parentId?: string } | null)?.parentId === parentId;
    },
    collisionDetector: closestCenter,
    // Without OptimisticSortingPlugin, which moves elements that Solid owns.
    plugins: [SortableKeyboardPlugin],
  });
  return (
    <div
      ref={sortable.ref}
      role="columnheader"
      tabindex="0"
      data-header={props.id}
      class="w-40 border px-3 py-2 select-none"
      onKeyDown={(e) => e.key === 'Enter' && props.onSort(props.id)}
    >
      {props.id}
    </div>
  );
}

function DndSpike() {
  const [groups, setGroups] = createSignal<Record<string, string[]>>({ root: ['Name', 'Age', 'City'], contact: ['Email', 'Phone'] });
  const [log, setLog] = createSignal({ starts: 0, drops: 0, canceled: false, maxDy: 0, targets: [] as string[], sorted: '' });
  const note = (change: Partial<ReturnType<typeof log>>) => setLog((l) => ({ ...l, ...change }));

  // The order lives in a signal and changes once, on drop.
  const onDragEnd = (e: DragEndEvent) => {
    note({ drops: log().drops + 1, canceled: e.canceled });
    const { source, target } = e.operation;
    if (e.canceled || !source || !target || source.id === target.id) return;
    const from = Object.keys(groups()).find((g) => groups()[g]!.includes(String(source.id)))!;
    const list = [...groups()[from]!];
    const to = list.indexOf(String(target.id));
    if (to < 0) return;
    list.splice(to, 0, ...list.splice(list.indexOf(String(source.id)), 1));
    setGroups((g) => ({ ...g, [from]: list }));
  };

  return (
    <>
      <button type="button" onClick={() => setGroups((g) => ({ ...g, root: [...g.root!, 'Late'] }))}>
        Add header
      </button>
      <DragDropProvider
        sensors={sensors}
        modifiers={[RestrictToHorizontalAxis]}
        onDragStart={() => note({ starts: log().starts + 1 })}
        onDragMove={(e) => note({ maxDy: Math.max(log().maxDy, Math.abs(e.operation.transform.y)) })}
        onDragOver={(e) => {
          const id = e.operation.target?.id;
          if (id != null) note({ targets: [...new Set([...log().targets, String(id)])] });
        }}
        onDragEnd={onDragEnd}
      >
        <For each={Object.keys(groups())}>
          {(parentId) => (
            <div class="my-4 flex" data-group={parentId}>
              <For each={groups()[parentId]}>
                {(id, index) => <Header id={id} index={index()} parentId={parentId} onSort={(sorted) => note({ sorted })} />}
              </For>
            </div>
          )}
        </For>
      </DragDropProvider>
      <output data-testid="log">{JSON.stringify(log())}</output>
    </>
  );
}

render(() => <DndSpike />, document.getElementById('root')!);
