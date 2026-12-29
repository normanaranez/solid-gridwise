import { DataGrid } from '@gridwise/solid';

const people = [
  { id: '1', name: 'Ada Lovelace', role: 'Engineer' },
  { id: '2', name: 'Grace Hopper', role: 'Admiral' },
  { id: '3', name: 'Alan Turing', role: 'Mathematician' },
];

export default function BasicGrid() {
  return (
    <DataGrid
      aria-label="People"
      data={people}
      getRowId={(person) => person.id}
      height={200}
      columns={[
        { accessorKey: 'name', header: 'Name' },
        { accessorKey: 'role', header: 'Role', cell: ({ row }) => <strong>{row.original.role}</strong> },
      ]}
    />
  );
}
