import { createSignal, For } from 'solid-js';
import { DataGrid, type GridColumnDef } from '@gridwise/solid';
import { currency, ordersFor, people, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const usd = currency();
const rows = people(100).map((p) => ({ ...p, orderCount: ordersFor(p.id).length }));
type Row = Person & { orderCount: number };

const columns: GridColumnDef<Row>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'orderCount', header: 'Orders', size: 100, meta: { dataType: 'number' } },
];

// One panel at a time, only for people with orders, at a fixed height that scrolls inside.
export default function MasterDetailSingle() {
  const [last, setLast] = createSignal('');
  return (
    <div style={{ display: 'grid', gap: '8px' }}>
      <DataGrid
        toolbarControls={allToolbarControls}
        sidebar={allSidebarTabs}
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        height={400}
        detailExpandMode="single"
        detailHeight={140}
        hasDetail={(r) => r.orderCount > 0}
        onDetailExpandedChange={(r, open) => setLast(`${open ? 'Opened' : 'Closed'} ${r.firstName} ${r.lastName}`)}
        renderDetail={(row) => (
          <ul style={{ margin: 0, 'padding-inline-start': '18px', 'font-size': '13px' }}>
            <For each={ordersFor(row.original.id)}>
              {(o) => (
                <li>
                  {o.date}: {o.quantity} × {o.product} ({usd.format(o.total)})
                </li>
              )}
            </For>
          </ul>
        )}
      />
      <p style={{ margin: 0, 'font-size': '13px' }} aria-live="polite">
        {last() || 'Rows without orders have no arrow.'}
      </p>
    </div>
  );
}
