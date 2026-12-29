import { createSignal } from 'solid-js';
import { DataGrid } from '@gridwise/solid';

const start = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), name: `Person ${i}`, age: 20 + (i % 50) }));

export function HydrationSpike() {
  const [people, setPeople] = createSignal(start);
  return (
    <>
      <button type="button" onClick={() => setPeople((list) => list.map((p) => ({ ...p, age: p.age + 1 })))}>
        Birthday
      </button>
      <DataGrid
        aria-label="People"
        data={people()}
        getRowId={(p) => p.id}
        columns={[
          { accessorKey: 'name', header: 'Name' },
          { accessorKey: 'age', header: 'Age', cell: ({ row }) => <b>{`age ${row.original.age}`}</b> },
          {
            id: 'broken',
            header: 'Broken',
            cell: ({ row }) => {
              if (row.id === '1') throw new Error('one bad cell');
              return <i>fine</i>;
            },
          },
        ]}
      />
    </>
  );
}
