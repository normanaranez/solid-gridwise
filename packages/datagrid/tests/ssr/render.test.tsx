// Spike 6, server half (DECISIONS S18): the grid renders in plain Node, without a DOM, storage or requests.
import { renderToString } from 'solid-js/web';
import { DataGrid } from '../../src';

const data = [
  { id: 'a', name: 'Ada', price: 3 },
  { id: 'b', name: 'Grace', price: -1 },
];

describe('server rendering', () => {
  it('renders headers, rows and custom cells with no browser globals', () => {
    expect(typeof document).toBe('undefined');
    const request = vi.spyOn(globalThis, 'fetch');
    const html = renderToString(() => (
      <DataGrid
        aria-label="People"
        data={data}
        getRowId={(r) => r.id}
        columns={[
          { accessorKey: 'name', header: 'Name' },
          { accessorKey: 'price', header: 'Price', cell: (c) => <b>{`$${Number(c.getValue())}`}</b> },
        ]}
      />
    ));
    expect(html).toContain('role="grid"');
    expect(html).toMatch(/Ada[\s\S]*\$3[\s\S]*Grace/);
    expect(html).toContain('data-hk');
    expect(request).not.toHaveBeenCalled();
    request.mockRestore();
  });

  it('renders the floating filters and the chips', () => {
    const html = renderToString(() => (
      <DataGrid
        aria-label="People"
        data={data}
        getRowId={(r) => r.id}
        columns={[{ accessorKey: 'name', header: 'Name' }]}
        floatingFilters
        initialConfig={{ columnFilters: [{ id: 'name', value: { kind: 'text', op: 'contains', value: 'Gra' } }] }}
      />
    ));
    expect(html).toMatch(/<input[^>]* value="Gra"/);
    expect(html).toContain('Clear all filters');
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain('Ada');
  });

  it('contains a failing cell on the server too', () => {
    const html = renderToString(() => (
      <DataGrid
        aria-label="People"
        data={data}
        getRowId={(r) => r.id}
        columns={[
          { accessorKey: 'name', header: 'Name' },
          {
            accessorKey: 'price',
            header: 'Price',
            cell: (c) => {
              if (Number(c.getValue()) < 0) throw new Error('negative');
              return <b>{String(c.getValue())}</b>;
            },
          },
        ]}
      />
    ));
    expect(html).toContain('aria-label="Error"');
    expect(html).toContain('Grace');
  });
});
