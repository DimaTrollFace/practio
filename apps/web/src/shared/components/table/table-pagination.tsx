import type {
  ReactTable,
  RowData,
  rowPaginationFeature,
  TableFeatures,
  TableState_RowPagination,
  Table_RowPagination,
} from '@tanstack/react-table';
import {
  Pagination,
  type PaginationProps,
} from '@/shared/components/pagination';

/** Feature sets passed to `TablePagination` must register `rowPaginationFeature`. */
export type PaginationFeatures = TableFeatures & {
  rowPaginationFeature: typeof rowPaginationFeature;
};

export interface TablePaginationProps<
  TFeatures extends PaginationFeatures,
  TData extends RowData,
  TValue = unknown,
> extends Pick<PaginationProps, 'pageSizeOptions'> {
  table: ReactTable<TFeatures, TData, TValue>;
}

// TanStack can't resolve feature APIs for a generic feature set, so this
// narrows the table type. It's safe: `PaginationFeatures` requires pagination.
function paginated<TFeatures extends PaginationFeatures, TData extends RowData>(
  table: ReactTable<TFeatures, TData, unknown>,
) {
  return table as unknown as Table_RowPagination<TFeatures, TData> & {
    state: TableState_RowPagination;
  };
}

/** `Pagination` driven by a TanStack table's pagination state. */
export const TablePagination = <
  TFeatures extends PaginationFeatures,
  TData extends RowData,
  TValue = unknown,
>({
  table,
  pageSizeOptions,
}: TablePaginationProps<TFeatures, TData, TValue>) => {
  const pagination = paginated(table as ReactTable<TFeatures, TData, unknown>);
  const { pageIndex, pageSize } = pagination.state.pagination;

  return (
    <Pagination
      page={pageIndex + 1}
      take={pageSize}
      count={pagination.getRowCount()}
      onPageChange={(page) => pagination.setPageIndex(page - 1)}
      onTakeChange={(take) => pagination.setPageSize(take)}
      pageSizeOptions={pageSizeOptions}
    />
  );
};
