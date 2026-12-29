// 10,000 rows in a real browser, where the virtualizer measures and scrolls for real.
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import { DataGrid } from '@gridwise/solid';
import './spikes.css';

const make = (count: number, prefix: string) => Array.from({ length: count }, (_, i) => ({ id: String(i), name: `${prefix} ${i}` }));

function TableSpike() {
  const [data, setData] = createSignal(make(10_000, 'Row'));
  return (
    <>
      <button type="button" onClick={() => setData((d) => make(d.length, 'New'))}>
        Replace data
      </button>
      <button type="button" onClick={() => setData(make(50, 'New'))}>
        Shorten
      </button>
      <DataGrid
        aria-label="Rows"
        data={data()}
        getRowId={(r) => r.id}
        columns={[
          { accessorKey: 'name', header: 'Name' },
          { id: 'note', header: 'Note', cell: ({ row }) => <input aria-label={`Note ${row.id}`} /> },
        ]}
      />
    </>
  );
}

render(() => <TableSpike />, document.getElementById('root')!);
