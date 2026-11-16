import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { DataTable } from './data-table';
import { TablePagination } from './table-pagination';

type Item = { id: string; name: string };

const items: Item[] = Array.from({ length: 30 }, (_, i) => ({
  id: String(i + 1),
  name: `Item ${i + 1}`,
}));

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});
const helper = createColumnHelper<typeof features, Item>();
const columns = helper.columns([helper.accessor('name', { header: 'Name' })]);

function PagedTable() {
  const table = useTable({
    features,
    columns,
    data: items,
    getRowId: (row) => row.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  });

  return (
    <>
      <DataTable table={table} />
      <TablePagination table={table} />
    </>
  );
}

function visibleNames() {
  const [, body] = screen.getAllByRole('rowgroup');
  return within(body)
    .getAllByRole('row')
    .map((row) => row.textContent);
}

describe('TablePagination', () => {
  it('shows the first page and one button per page', () => {
    renderWithProviders(<PagedTable />);

    expect(visibleNames()).toHaveLength(10);
    expect(visibleNames()[0]).toBe('Item 1');
    expect(
      within(screen.getByTestId('table-pages')).getByRole('button', {
        current: 'page',
      }).textContent,
    ).toBe('1');
    expect(
      within(screen.getByTestId('table-pages'))
        .getAllByRole('button')
        .map((b) => b.textContent)
        .filter(Boolean),
    ).toEqual(['1', '2', '3']);
  });

  it('moves to the clicked page', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PagedTable />);
    await user.click(
      within(screen.getByTestId('table-pages')).getByRole('button', {
        name: /page 2/i,
      }),
    );

    expect(visibleNames()[0]).toBe('Item 11');
  });

  it('offers 10, 25, 50 and 100 rows per page', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PagedTable />);

    await user.click(
      within(screen.getByTestId('table-page-size')).getByRole('combobox'),
    );
    const options = within(screen.getByRole('listbox')).getAllByRole('option');

    expect(options.map((o) => o.textContent)).toEqual([
      '10',
      '25',
      '50',
      '100',
    ]);

    await user.click(options[1]);

    expect(visibleNames()).toHaveLength(25);
  });
});
