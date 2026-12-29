import { createEffect, createMemo, createUniqueId, Index, Match, on, onCleanup, Show, Switch, type Component } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import type { RowData } from '@tanstack/solid-table';
import type { CellEditorProps, EditMove, GridColumnMeta, GridRow } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { ControlledInput } from '../../components/ControlledInput';
import type { EditingInternal } from './useCellEditing';
import type { EditorKind } from './editorKind';

export interface CellEditorHostProps<TData extends RowData> {
  row: GridRow<TData>;
  columnId: string;
  meta: GridColumnMeta;
  editor: EditorKind;
  /** Whether this editor should take focus (the active cell; in row mode, the others don't). */
  active: boolean;
}

/** The editor shown in a cell while it is edited: a built-in input, or the column's own component. */
export function CellEditor<TData extends RowData>(props: CellEditorHostProps<TData>) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const editing = grid.editing as EditingInternal<TData>;
  // An editor belongs to one cell for life.
  const rowId = props.row.id;
  const columnId = props.columnId;
  const draft = createMemo(() => editing.getDraft(rowId, columnId));
  const error = createMemo(() => editing.getError(rowId, columnId));
  const label = () => grid.locale.editCell(grid.getLabel(columnId));
  const initialText = () => (props.active ? editing.initialText : undefined);
  const errorId = createUniqueId();
  let wrapper!: HTMLDivElement;

  // Focus the editor when it becomes the active one. With typed text, the caret goes after it; otherwise select all.
  createEffect(
    on(
      () => props.active,
      (active) => {
        if (!active) return;
        const el = wrapper.querySelector<HTMLElement>('input, select, textarea, [tabindex]');
        if (!el) return;
        el.focus({ preventScroll: true });
        if (el instanceof HTMLInputElement && el.type === 'text') {
          if (initialText() !== undefined) el.setSelectionRange(el.value.length, el.value.length);
          else el.select();
        }
      },
    ),
  );

  const finish = (move: EditMove | 'cancel') => {
    if (move === 'cancel') {
      editing.stop({ cancel: true });
      ui.focusCell(rowId, columnId);
      return;
    }
    if (editing.mode === 'row' && (move === 'next' || move === 'previous')) {
      ui.moveRowEditor(rowId, columnId, move);
      return;
    }
    editing.commit(move);
  };

  // Delegated, not `on:`: stopping the native event here would keep it from a custom editor's own `onKeyDown`.
  const onKeyDown = (e: KeyboardEvent) => {
    // Keys typed in an editor never reach the grid's navigation.
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      finish('cancel');
    } else if (e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      finish(e.shiftKey ? 'up' : 'down');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      finish(e.shiftKey ? 'previous' : 'next');
    }
  };

  // The browser fires `blur` when a focused element is removed (its row scrolled away). That isn't the user leaving it.
  let removed = false;
  onCleanup(() => (removed = true));

  // Leaving the editor commits, unless focus stays in this cell (or, in row mode, in this row).
  const onFocusOut = (e: FocusEvent) => {
    if (removed || ui.isMoving()) return;
    const next = e.relatedTarget as Node | null;
    if (next && wrapper.contains(next)) return;
    if (editing.mode === 'row') {
      const rowEl = wrapper.closest('[role="row"]');
      // The row's detail panel lives inside the row element but isn't part of the row edit. Only this row's panel counts:
      // a grid nested in an outer grid's panel has that panel around all of it.
      const panel = (next as Element | null)?.closest?.('[data-dg-detail]');
      if (next && rowEl?.contains(next) && !(panel && rowEl.contains(panel))) return;
    }
    const { active } = editing;
    if (!active) return;
    if (editing.mode === 'row' || (active.rowId === rowId && active.columnId === columnId)) editing.commit('none');
  };

  const set = (value: unknown) => editing.setDraft(rowId, columnId, value);
  const describedBy = () => (error() ? errorId : undefined);
  const className = () => `dg-editor ${ui.classNames.editor ?? ''}`;
  const custom = createMemo(() => (typeof props.editor === 'string' ? undefined : (props.editor as Component<CellEditorProps>)));

  const SelectEditor = () => {
    const options = () => props.meta.editorOptions ?? [];
    const index = createMemo(() => options().findIndex((o) => Object.is(o.value, draft())));
    let select!: HTMLSelectElement;
    // After the options are there: a select can only show a value it has.
    createEffect(() => {
      options();
      select.value = index() < 0 ? '' : String(index());
    });
    return (
      <select
        ref={select}
        aria-label={label()}
        aria-invalid={error() ? true : undefined}
        aria-describedby={describedBy()}
        class={className()}
        onChange={(e) => {
          const option = options()[Number(e.currentTarget.value)];
          if (!option) return;
          set(option.value);
          if (editing.mode === 'row') return;
          editing.commit('none');
          ui.focusCell(rowId, columnId);
        }}
      >
        <Show when={index() < 0}>
          <option value="" disabled />
        </Show>
        <Index each={options()}>{(o, i) => <option value={String(i)}>{o().label}</option>}</Index>
      </select>
    );
  };

  return (
    <div ref={wrapper} class="dg-editor-wrap" onKeyDown={onKeyDown} onFocusOut={onFocusOut}>
      <Switch
        fallback={
          <ControlledInput
            aria-label={label()}
            aria-invalid={error() ? true : undefined}
            aria-describedby={describedBy()}
            class={className()}
            type={props.editor === 'date' ? 'date' : 'text'}
            inputMode={props.editor === 'number' ? 'decimal' : undefined}
            value={String(draft() ?? '')}
            onInput={set}
          />
        }
      >
        <Match when={custom()}>
          <Dynamic
            component={custom()}
            value={draft()}
            row={props.row.original}
            columnId={columnId}
            onChange={set}
            onCommit={(move?: EditMove) => finish(move ?? 'none')}
            onCancel={() => finish('cancel')}
            error={error()}
            options={props.meta.editorOptions}
            ariaLabel={label()}
            initialText={initialText()}
          />
        </Match>
        <Match when={props.editor === 'select'}>
          <SelectEditor />
        </Match>
      </Switch>
      <Show when={error()}>
        <div id={errorId} class="dg-edit-msg">
          {error()}
        </div>
      </Show>
    </div>
  );
}
