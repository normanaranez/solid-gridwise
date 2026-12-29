// No JSX and no Solid compiler: resolves the package's compiled browser build.
import { createComponent, render } from 'solid-js/web';
import { DataGrid } from '@gridwise/solid';
import { toCsv } from '@gridwise/solid/headless';

if (typeof toCsv !== 'function') throw new Error('the headless entry is empty');
render(
  () =>
    createComponent(DataGrid<{ id: string; name: string }>, {
      'aria-label': 'Plain',
      data: [{ id: '1', name: 'Ada Lovelace' }],
      getRowId: (p) => p.id,
      columns: [{ accessorKey: 'name', header: 'Name' }],
    }),
  document.getElementById('app')!,
);
