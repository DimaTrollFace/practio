import { Table, TableBody, TableHead, TableRow } from '@mui/material';
import type { ReactTable, RowData } from '@tanstack/react-table';
import {
  BodyCell,
  SortableHeaderCell,
  type SortingFeatures,
} from './components';
import styles from './data-table.module.scss';

/** Feature sets passed to `DataTable` must register `rowSortingFeature`. */
export type DataTableFeatures = SortingFeatures;

export interface DataTableProps<
  TFeatures extends DataTableFeatures,
  TData extends RowData,
  TValue = unknown,
> {
  table: ReactTable<TFeatures, TData, TValue>;
}

export const DataTable = <
  TFeatures extends DataTableFeatures,
  TData extends RowData,
  TValue = unknown,
>({
  table,
}: DataTableProps<TFeatures, TData, TValue>) => {
  return (
    <Table className={styles.root}>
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
