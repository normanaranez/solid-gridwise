import { createSignal } from 'solid-js';
import { DataGrid } from '@gridwise/solid';

type Person = { id: string; name: string; born: number };
const start: Person[] = [
  { id: '1', name: 'Ada Lovelace', born: 1815 },
  { id: '2', name: 'Grace Hopper', born: 1906 },
];

export function People() {
  const [people, setPeople] = createSignal(start);
  return (
    <>
      <button type="button" onClick={() => setPeople((list) => [...list, { id: '3', name: 'Alan Turing', born: 1912 }])}>
        Add
      </button>
      <DataGrid
        aria-label="People"
        data={people()}
        getRowId={(p) => p.id}
        columns={[
          { accessorKey: 'name', header: 'Name' },
          { accessorKey: 'born', header: 'Born', cell: ({ row }) => <b>{`born ${row.original.born}`}</b> },
        ]}
      />
    </>
  );
}
