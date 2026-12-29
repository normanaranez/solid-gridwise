import { render } from '@solidjs/testing-library';
import { expect, test } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

test('classNames.filterCell styles each floating filter cell (filterRow still works until 1.0)', () => {
  const { unmount } = render(() => (
    <DataGrid<Item> columns={columns} data={[{ id: 'a', name: 'Ada' }]} getRowId={(r) => r.id} height={300} floatingFilters classNames={{ filterCell: 'my-filter' }} />
  ));
  expect(document.querySelector('.my-filter')).not.toBeNull();
  unmount();
});
