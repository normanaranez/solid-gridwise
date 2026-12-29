// Spike 7 (DECISIONS S19): one failing cell can't take the grid down.
import { render, screen } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { DataGrid } from '../../src';

type Item = { id: string; name: string; price: number };

function setup() {
  const [data, setData] = createSignal<Item[]>([
    { id: 'a', name: 'Lamp', price: 3 },
    { id: 'b', name: 'Desk', price: -1 },
  ]);
  const onRenderError = vi.fn();
  const Price = (props: { value: number }) => {
    const text = () => {
      if (props.value < 0) throw new Error('negative price');
      return `$${props.value.toFixed(2)}`;
    };
    return <span>{text()}</span>;
  };
  render(() => (
    <DataGrid
      aria-label="Items"
      data={data()}
      getRowId={(r) => r.id}
      onRenderError={onRenderError}
      columns={[
        { accessorKey: 'name', header: 'Name' },
        { accessorKey: 'price', header: 'Price', cell: (c) => <Price value={Number(c.getValue())} /> },
      ]}
    />
  ));
  return { onRenderError, setPrice: (id: string, price: number) => setData((d) => d.map((r) => (r.id === id ? { ...r, price } : r))) };
}
const marks = () => screen.queryAllByRole('img', { name: 'Error' });

describe('cell error boundary contract', () => {
  it('marks the failing cell, renders its neighbours and reports the error once', () => {
    const { onRenderError } = setup();
    expect(marks()).toHaveLength(1);
    expect(screen.getByText('Desk')).toBeInTheDocument();
    expect(screen.getByText('$3.00')).toBeInTheDocument();
    expect(onRenderError).toHaveBeenCalledTimes(1);
    expect(onRenderError).toHaveBeenCalledWith(expect.objectContaining({ message: 'negative price' }), { rowId: 'b', columnId: 'price' });
  });

  it('recovers when the value changes', () => {
    const { setPrice } = setup();
    setPrice('b', 5);
    expect(marks()).toHaveLength(0);
    expect(screen.getByText('$5.00')).toBeInTheDocument();
  });

  it('catches an error that a later update causes, and reports a second failure again', () => {
    const { onRenderError, setPrice } = setup();
    setPrice('a', -2);
    expect(marks()).toHaveLength(2);
    expect(onRenderError).toHaveBeenCalledTimes(2);
    setPrice('a', -3);
    expect(marks()).toHaveLength(2);
    expect(onRenderError).toHaveBeenCalledTimes(3);
    setPrice('a', 4);
    expect(screen.getByText('$4.00')).toBeInTheDocument();
  });

  it.each([
    ['a string', 'plain text'],
    ['an object', { code: 7 }],
    ['undefined', undefined],
  ])('reports %s thrown by a cell as it was thrown, not in an Error around it', (_, thrown) => {
    const onRenderError = vi.fn();
    const Bad = () => {
      throw thrown;
    };
    render(() => (
      <DataGrid aria-label="Items" data={[{ id: 'a' }]} getRowId={(r) => r.id} onRenderError={onRenderError} columns={[{ id: 'bad', header: 'Bad', cell: () => <Bad /> }]} />
    ));
    expect(marks()).toHaveLength(1);
    expect(onRenderError.mock.calls).toEqual([[thrown, { rowId: 'a', columnId: 'bad' }]]);
  });

  it("keeps an app's own error with a cause", () => {
    const error = new Error('could not draw', { cause: 'no price' });
    const onRenderError = vi.fn();
    const Bad = () => {
      throw error;
    };
    render(() => (
      <DataGrid aria-label="Items" data={[{ id: 'a' }]} getRowId={(r) => r.id} onRenderError={onRenderError} columns={[{ id: 'bad', header: 'Bad', cell: () => <Bad /> }]} />
    ));
    expect(onRenderError.mock.calls[0]![0]).toBe(error);
  });
});
