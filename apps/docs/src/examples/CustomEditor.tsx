import { createSignal } from 'solid-js';
import { DataGrid, type CellEditorProps, type CellEditParams, type GridColumnDef } from '@gridwise/solid';
import { people, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

/** A 0–5 rating slider. Enter saves, Escape cancels, Tab saves and moves on. */
function RatingEditor(props: CellEditorProps) {
  const rating = () => (typeof props.value === 'number' ? props.value : 0);
  return (
    <div style={{ display: 'flex', 'align-items': 'center', gap: '6px', width: '100%', padding: '0 6px' }}>
      <input
        type="range"
        min={0}
        max={5}
        step={0.5}
        value={rating()}
        aria-label={props.ariaLabel}
        style={{ flex: 1 }}
        onInput={(e) => props.onChange(Number(e.currentTarget.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') props.onCommit('down');
          else if (e.key === 'Escape') props.onCancel();
          else if (e.key === 'Tab') {
            e.preventDefault();
            props.onCommit(e.shiftKey ? 'previous' : 'next');
          }
        }}
      />
      <output style={{ width: '28px', 'text-align': 'right' }}>{rating().toFixed(1)}</output>
    </div>
  );
}

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  {
    accessorKey: 'rating',
    header: 'Rating',
    size: 200,
    meta: {
      dataType: 'number',
      editable: true,
      editor: RatingEditor,
      valueFormatter: (v) => `${'★'.repeat(Math.round(Number(v)))}${'☆'.repeat(5 - Math.round(Number(v)))} ${Number(v).toFixed(1)}`,
    },
  },
  { accessorKey: 'title', header: 'Title' },
];

// meta.editor accepts your own component. It gets the draft value and onChange/onCommit/onCancel.
// Read them from `props`, so the editor follows the draft.
export default function CustomEditor() {
  const [rows, setRows] = createSignal(people(50));
  const onCellEdit = ({ rowId, columnId, newValue }: CellEditParams<Person>) => {
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, [columnId]: newValue } : r)));
  };
  return <DataGrid columns={columns} data={rows()} getRowId={(r) => r.id} height={380} onCellEdit={onCellEdit} toolbarControls={allToolbarControls} sidebar={allSidebarTabs} />;
}
