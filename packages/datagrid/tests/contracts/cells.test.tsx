// Spike 2 (DECISIONS S6, S7): new row objects with the same ids keep the DOM, focus, typed text and component state.
import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createSignal, onCleanup } from 'solid-js';
import { DataGrid, type GridColumnDef } from '../../src';

type Person = { id: string; name: string; age: number };
const people = (): Person[] => [
  { id: 'a', name: 'Ada', age: 36 },
  { id: 'b', name: 'Grace', age: 85 },
];
const setup = (columns: GridColumnDef<Person>[]) => {
  const [data, setData] = createSignal(people());
  render(() => <DataGrid aria-label="People" data={data()} getRowId={(p) => p.id} columns={columns} />);
  return { setData };
};

describe('custom cells contract', () => {
  it('keeps focus, a half-typed input and the element across new row objects', async () => {
    const { setData } = setup([{ accessorKey: 'name', header: 'Name', cell: ({ row }) => <input aria-label={`Note ${row.id}`} /> }]);
    const input = screen.getByLabelText<HTMLInputElement>('Note a');
    await userEvent.type(input, 'half');
    setData(people());
    expect(screen.getByLabelText('Note a')).toBe(input);
    expect(input).toHaveFocus();
    expect(input).toHaveValue('half');
  });

  it("keeps a cell component's state while its values update", async () => {
    const cleaned = vi.fn();
    const Counter = (props: { age: number }) => {
      const [clicks, setClicks] = createSignal(0);
      onCleanup(cleaned);
      return <button onClick={() => setClicks((c) => c + 1)}>{`age ${props.age}, ${clicks()} clicks`}</button>;
    };
    const { setData } = setup([{ accessorKey: 'age', header: 'Age', cell: ({ row }) => <Counter age={row.original.age} /> }]);
    await userEvent.click(screen.getByText('age 36, 0 clicks'));
    setData(people().map((p) => ({ ...p, age: p.age + 1 })));
    expect(screen.getByText('age 37, 1 clicks')).toBeInTheDocument();
    expect(cleaned).not.toHaveBeenCalled();
  });

  it('updates a cell that reads its value in the function body', () => {
    const { setData } = setup([
      {
        accessorKey: 'age',
        header: 'Age',
        cell: ({ getValue }) => {
          const age = Number(getValue());
          return <b>{age > 40 ? 'senior' : 'junior'}</b>;
        },
      },
    ]);
    expect(screen.getAllByRole('gridcell').map((el) => el.textContent)).toEqual(['junior', 'senior']);
    setData(people().map((p) => ({ ...p, age: 50 })));
    expect(screen.getAllByRole('gridcell').map((el) => el.textContent)).toEqual(['senior', 'senior']);
  });

  it('moves row elements when the order changes instead of recreating them', async () => {
    const { setData } = setup([{ accessorKey: 'name', header: 'Name' }]);
    const ada = screen.getByText('Ada').closest('[role=row]');
    setData(people().reverse());
    expect(screen.getByText('Ada').closest('[role=row]')).toBe(ada);
    // Rows are placed by transform; aria-rowindex carries the visual order.
    expect(ada).toHaveAttribute('aria-rowindex', '3');
  });
});
