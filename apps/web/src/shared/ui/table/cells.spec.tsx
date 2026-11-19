import { Table, TableBody, TableHead, TableRow } from '@mui/material';
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { BodyCell } from './body-cell';
import { HeaderCell } from './header-cell';

type Person = { id: string; first: string; last: string };

const people: Person[] = [{ id: '1', first: 'Ada', last: 'Lovelace' }];

// No sorting feature: the plain cells must work with any feature set.
const features = tableFeatures({});
const helper = createColumnHelper<typeof features, Person>();
// `id` sits outside the group, so the group row holds a placeholder above it.
const columns = helper.columns([
  helper.accessor('id', { header: 'Id' }),
  helper.group({
    id: 'person',
    header: 'Person',
    columns: helper.columns([
      helper.accessor('first', { header: 'First' }),
      helper.accessor('last', {
        header: 'Last',
        cell: (info) => info.getValue().toUpperCase(),
      }),
    ]),
  }),
]);

function PlainTable() {
  const table = useTable({ features, columns, data: people });

  return (
    <Table>
      <TableHead>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => (
              <HeaderCell key={header.id} header={header} />
            ))}
          </TableRow>
        ))}
      </TableHead>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getAllCells().map((cell) => (
              <BodyCell key={cell.id} cell={cell} />
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

describe('table cells', () => {
  it('renders header templates with their column span', () => {
    renderWithProviders(<PlainTable />);
    const [groupRow, leafRow] = within(
      screen.getAllByRole('rowgroup')[0],
    ).getAllByRole('row');

    const [placeholder, group] = within(groupRow).getAllByRole('columnheader');
    // A placeholder keeps its column's place but shows no header twice.
    expect(placeholder.textContent).toBe('');
    expect(group.textContent).toBe('Person');
    expect(group.getAttribute('colspan')).toBe('2');
    expect(
      within(leafRow)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Id', 'First', 'Last']);
  });

  it('renders cell templates', () => {
    renderWithProviders(<PlainTable />);
    const [, body] = screen.getAllByRole('rowgroup');

    expect(
      within(body)
        .getAllByRole('cell')
        .map((td) => td.textContent),
    ).toEqual(['1', 'Ada', 'LOVELACE']);
  });
});
