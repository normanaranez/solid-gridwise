import { createSignal } from 'solid-js';
import { DataGrid, type GridColumnDef } from '@gridwise/solid';
import { people, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'status', header: 'Status', size: 120 },
];

function EditPanel(props: { person: Person; onSave: (next: Person) => void }) {
  // The person's values when the panel opens; typing changes only these.
  const [title, setTitle] = createSignal(props.person.title);
  const [status, setStatus] = createSignal(props.person.status);
  return (
    <form
      style={{ display: 'flex', gap: '12px', 'align-items': 'end', 'flex-wrap': 'wrap', 'font-size': '13px' }}
      onSubmit={(e) => {
        e.preventDefault();
        props.onSave({ ...props.person, title: title(), status: status() });
      }}
    >
      <label style={{ display: 'grid', gap: '4px' }}>
        Title
        <input value={title()} onInput={(e) => setTitle(e.currentTarget.value)} style={{ padding: '4px 6px', border: '1px solid #94a3b8', 'border-radius': '4px' }} />
      </label>
      <label style={{ display: 'grid', gap: '4px' }}>
        Status
        <select value={status()} onChange={(e) => setStatus(e.currentTarget.value as Person['status'])} style={{ padding: '4px 6px' }}>
          <option value="active">Active</option>
          <option value="on-leave">On leave</option>
          <option value="inactive">Inactive</option>
        </select>
      </label>
      <button type="submit" style={{ padding: '4px 12px', border: '1px solid #94a3b8', 'border-radius': '4px' }}>
        Save
      </button>
    </form>
  );
}

// A form in the panel. Typing here never triggers grid shortcuts, and Escape returns to the row.
export default function MasterDetailForm() {
  const [rows, setRows] = createSignal(people(100));
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={columns}
      data={rows()}
      getRowId={(r) => r.id}
      height={420}
      renderDetail={(row) => (
        <EditPanel person={row.original} onSave={(next) => setRows((prev) => prev.map((r) => (r.id === next.id ? next : r)))} />
      )}
    />
  );
}
