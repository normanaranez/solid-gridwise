// Checked against the built types by `pnpm typecheck:dist`: the row type reaches every callback.
import { DataGrid } from '@gridwise/solid';

type Person = { id: string; name: string };
const people: Person[] = [];

export const ok = () => (
  <DataGrid data={people} getRowId={(p) => p.id} columns={[{ accessorKey: 'name', header: 'Name', cell: (c) => c.row.original.name }]} />
);

export const wrong = () => (
  <DataGrid
    data={people}
    // @ts-expect-error `Person` has no `age`.
    getRowId={(p) => p.age}
    columns={[]}
  />
);
