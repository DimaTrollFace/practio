import { Table, TableBody, TableHead, TableRow } from '@mui/material';
import type { ReactTable, RowData } from '@tanstack/react-table';
import { BodyCell } from './body-cell';
import {
  SortableHeaderCell,
  type SortingFeatures,
} from './sortable-header-cell';
import styles from './data-table.module.scss';

/** Feature sets passed to `DataTable` must register `rowSortingFeature`. */
export type DataTableFeatures = SortingFeatures;

export interface DataTableProps<
  TFeatures extends DataTableFeatures,
  TData extends RowData,
  TValue = unknown,
> {
  table: ReactTable<TFeatures, TData, TValue>;
  /**
   * Keeps the header row in view while rows scroll. It sticks to the nearest
   * scrolling ancestor, so place the table inside one (e.g. `ListResult`).
   * On by default; pass `false` to let the header scroll away.
   */
  stickyHeader?: boolean;
}

export const DataTable = <
  TFeatures extends DataTableFeatures,
  TData extends RowData,
  TValue = unknown,
>({
  table,
  stickyHeader = true,
}: DataTableProps<TFeatures, TData, TValue>) => {
  return (
    <Table className={styles.root} stickyHeader={stickyHeader}>
      <TableHead>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <SortableHeaderCell key={header.id} header={header} />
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
};
