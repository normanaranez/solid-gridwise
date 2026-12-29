import { createResource, Show } from 'solid-js';
import { DataGrid, type GridColumnDef } from '@gridwise/solid';
import { currency, fetchOrders, people, type Order, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();
const customers = people(300);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'city', header: 'City' },
  { accessorKey: 'status', header: 'Status', size: 120 },
];

const orderColumns: GridColumnDef<Order>[] = [
  { accessorKey: 'date', header: 'Date', meta: { dataType: 'date' } },
  { accessorKey: 'product', header: 'Product', size: 180 },
  { accessorKey: 'quantity', header: 'Qty', size: 80, meta: { dataType: 'number' } },
  { accessorKey: 'total', header: 'Total', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
];

/** Loads its own data when it mounts: panels only render while their row is on screen. */
function CustomerDetail(props: { person: Person }) {
  const [orders] = createResource(() => props.person.id, fetchOrders);

  return (
    <div style={{ display: 'grid', 'grid-template-columns': '220px 1fr', gap: '16px' }}>
      <dl style={{ margin: 0, 'font-size': '13px', display: 'grid', gap: '4px' }}>
        <dt style={{ 'font-weight': 600 }}>Email</dt>
        <dd style={{ margin: 0 }}>{props.person.email}</dd>
        <dt style={{ 'font-weight': 600 }}>Title</dt>
        <dd style={{ margin: 0 }}>{props.person.title}</dd>
        <dt style={{ 'font-weight': 600 }}>Joined</dt>
        <dd style={{ margin: 0 }}>{props.person.joined}</dd>
      </dl>
      <Show when={!orders.loading && orders()} fallback={<p style={{ margin: 0, 'font-size': '13px' }}>Loading orders…</p>}>
        {(loaded) => (
          <Show when={loaded().length} fallback={<p style={{ margin: 0, 'font-size': '13px' }}>No orders yet.</p>}>
            <DataGrid
              toolbarControls={allToolbarControls}
              sidebar={allSidebarTabs}
              aria-label={`Orders of ${props.person.firstName} ${props.person.lastName}`}
              columns={orderColumns}
              data={loaded()}
              getRowId={(o) => o.id}
              height={Math.min(220, 40 + loaded().length * 36)}
            />
          </Show>
        )}
      </Show>
    </div>
  );
}

// Click the arrow, or press Alt+Enter on any cell, to open a row. Tab moves into the open
// panel, and Escape brings you back to the row. The panel can hold anything, here a nested grid.
export default function MasterDetail() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={columns}
      data={customers}
      getRowId={(r) => r.id}
      height={480}
      renderDetail={(row) => <CustomerDetail person={row.original} />}
    />
  );
}
