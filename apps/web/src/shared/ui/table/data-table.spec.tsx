import {
  columnPinningFeature,
  columnSizingFeature,
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
  type SortingState,
} from '@tanstack/react-table';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { DataTable } from './data-table';

type Person = { id: string; name: string; age: number };

const people: Person[] = [
  { id: '1', name: 'Grace', age: 85 },
  { id: '2', name: 'Ada', age: 36 },
  { id: '3', name: 'Linus', age: 54 },
];

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});
const helper = createColumnHelper<typeof features, Person>();
const columns = helper.columns([
  helper.accessor('name', { header: 'Name' }),
  helper.accessor('age', { header: 'Age', enableSorting: false }),
]);

function PeopleTable({
  sorting,
  onSortingChange,
  stickyHeader,
}: {
  sorting?: SortingState;
  onSortingChange?: (updater: unknown) => void;
  stickyHeader?: boolean;
}) {
  const table = useTable({
    features,
    columns,
    data: people,
    getRowId: (row) => row.id,
    ...(sorting && onSortingChange
      ? { manualSorting: true, state: { sorting }, onSortingChange }
      : {}),
  });
  return <DataTable table={table} stickyHeader={stickyHeader} />;
}

function names(): string[] {
  const [, body] = screen.getAllByRole('rowgroup');
  return within(body)
    .getAllByRole('row')
    .map((row) => within(row).getAllByRole('cell')[0].textContent ?? '');
}

describe('DataTable', () => {
  it('renders headers and rows', () => {
    renderWithProviders(<PeopleTable />);

    expect(
      screen.getAllByRole('columnheader').map((h) => h.textContent),
    ).toEqual(['Name', 'Age']);
    expect(names()).toEqual(['Grace', 'Ada', 'Linus']);
  });

  it('cycles sorting ascending, descending, then off', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PeopleTable />);
    const [nameHeader] = screen.getAllByRole('columnheader');
    const toggle = within(nameHeader).getByRole('button');

    await user.click(toggle);
    expect(names()).toEqual(['Ada', 'Grace', 'Linus']);
    expect(nameHeader.getAttribute('aria-sort')).toBe('ascending');

    await user.click(toggle);
    expect(names()).toEqual(['Linus', 'Grace', 'Ada']);
    expect(nameHeader.getAttribute('aria-sort')).toBe('descending');

    await user.click(toggle);
    expect(names()).toEqual(['Grace', 'Ada', 'Linus']);
    expect(nameHeader.getAttribute('aria-sort')).toBeNull();
  });

  it('renders no sort toggle for columns with sorting disabled', () => {
    renderWithProviders(<PeopleTable />);
    const [, ageHeader] = screen.getAllByRole('columnheader');

    expect(within(ageHeader).queryByRole('button')).toBeNull();
    expect(ageHeader.textContent).toBe('Age');
  });

  it('delegates sorting to the owner in manual mode', async () => {
    const user = userEvent.setup();
    const onSortingChange = vi.fn();
    renderWithProviders(
      <PeopleTable sorting={[]} onSortingChange={onSortingChange} />,
    );
    const [nameHeader] = screen.getAllByRole('columnheader');

    await user.click(within(nameHeader).getByRole('button'));

    expect(onSortingChange).toHaveBeenCalledOnce();
    expect(names()).toEqual(['Grace', 'Ada', 'Linus']);
  });

  it('keeps header cells in place unless stickyHeader is false', () => {
    const { unmount } = renderWithProviders(<PeopleTable />);
    const isSticky = () =>
      screen
        .getAllByRole('columnheader')
        .map((th) => th.classList.contains('MuiTableCell-stickyHeader'));

    expect(isSticky()).toEqual([true, true]);

    unmount();
    renderWithProviders(<PeopleTable stickyHeader={false} />);

    expect(isSticky()).toEqual([false, false]);
  });
});

const pinningFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
  columnSizingFeature,
  columnPinningFeature,
});
const pinningHelper = createColumnHelper<typeof pinningFeatures, Person>();
const pinningColumns = pinningHelper.columns([
  pinningHelper.accessor('name', { header: 'Name' }),
  pinningHelper.accessor('age', { header: 'Age' }),
  pinningHelper.display({ id: 'actions', header: 'Actions', size: 80 }),
]);

function PinnedTable({
  columnPinning = { start: [], end: ['actions'] },
}: {
  columnPinning?: { start: string[]; end: string[] };
}) {
  const table = useTable({
    features: pinningFeatures,
    columns: pinningColumns,
    data: people,
    getRowId: (row) => row.id,
    initialState: { columnPinning },
  });
  return <DataTable table={table} />;
}

describe('DataTable column pinning', () => {
  it('makes pinned header and body cells sticky with the column size', () => {
    renderWithProviders(<PinnedTable />);
    const headers = screen.getAllByRole('columnheader');
    const actionsHeader = headers[2];
    const [, body] = screen.getAllByRole('rowgroup');
    const firstRowCells = within(
      within(body).getAllByRole('row')[0],
    ).getAllByRole('cell');

    for (const cell of [actionsHeader, firstRowCells[2]]) {
      expect(cell.getAttribute('data-pinned')).toBe('end');
      expect(cell.style.position).toBe('sticky');
      expect(cell.style.insetInlineEnd).toBe('0px');
      expect(cell.style.width).toBe('80px');
    }
  });

  it('offsets each start-pinned column by the ones before it', () => {
    renderWithProviders(
      <PinnedTable columnPinning={{ start: ['name', 'age'], end: [] }} />,
    );
    const [nameHeader, ageHeader] = screen.getAllByRole('columnheader');

    expect(nameHeader.getAttribute('data-pinned')).toBe('start');
    expect(nameHeader.style.insetInlineStart).toBe('0px');
    expect(ageHeader.getAttribute('data-pinned')).toBe('start');
    // TanStack's default column size.
    expect(ageHeader.style.insetInlineStart).toBe('150px');
    expect(ageHeader.style.insetInlineEnd).toBe('');
  });

  it('leaves unpinned columns in the normal flow', () => {
    renderWithProviders(<PinnedTable />);
    const [nameHeader] = screen.getAllByRole('columnheader');

    expect(nameHeader.hasAttribute('data-pinned')).toBe(false);
    expect(nameHeader.style.position).toBe('');
  });

  it('ignores pinning for tables without the pinning feature', () => {
    renderWithProviders(<PeopleTable />);

    expect(
      screen
        .getAllByRole('columnheader')
        .some((th) => th.hasAttribute('data-pinned')),
    ).toBe(false);
  });
});
