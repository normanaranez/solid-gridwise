import { DataGrid, type GridColumnDef } from '@gridwise/solid';
import { people, type Person } from './mockApi';

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 130 },
  { accessorKey: 'lastName', header: 'Last name', size: 130 },
];
const data = people(50);

// The grid fills its container by default, even inside a flex row like this one; `width` sets it instead.
export default function GridSize() {
  return (
    <div class="flex flex-col gap-4">
      <div class="flex">
        <DataGrid aria-label="Fills the row" columns={columns} data={data} getRowId={(r) => r.id} height={220} />
      </div>
      <DataGrid aria-label="360 pixels wide" columns={columns} data={data} getRowId={(r) => r.id} height={220} width={360} />
    </div>
  );
}
