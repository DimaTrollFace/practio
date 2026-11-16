import { MenuItem, Pagination, Select } from '@mui/material';
import type {
  ReactTable,
  RowData,
  rowPaginationFeature,
  TableFeatures,
  TableState_RowPagination,
  Table_RowPagination,
} from '@tanstack/react-table';
import { useId } from 'react';
import { useTranslate } from '@/shared/i18n';
import styles from './table-pagination.module.scss';

/** Feature sets passed to `TablePagination` must register `rowPaginationFeature`. */
export type PaginationFeatures = TableFeatures & {
  rowPaginationFeature: typeof rowPaginationFeature;
};

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export interface TablePaginationProps<
  TFeatures extends PaginationFeatures,
  TData extends RowData,
  TValue = unknown,
> {
  table: ReactTable<TFeatures, TData, TValue>;
  pageSizeOptions?: number[];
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

/** Rows-per-page select on the left, page buttons on the right. */
export const TablePagination = <
  TFeatures extends PaginationFeatures,
  TData extends RowData,
  TValue = unknown,
>({
  table,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
}: TablePaginationProps<TFeatures, TData, TValue>) => {
  const { t } = useTranslate();
  const labelId = useId();
  const pagination = paginated(table as ReactTable<TFeatures, TData, unknown>);
  const { pageIndex, pageSize } = pagination.state.pagination;

  return (
    <div className={styles.root}>
      <div className={styles.pageSize}>
        <span id={labelId}>{t('table-rows-per-page')}</span>
        <Select
          size="small"
          className={styles.select}
          value={pageSize}
          onChange={(event) =>
            pagination.setPageSize(Number(event.target.value))
          }
          inputProps={{ 'aria-labelledby': labelId }}
          data-testid="table-page-size"
        >
          {pageSizeOptions.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </Select>
      </div>
      <Pagination
        className={styles.pages}
        color="primary"
        shape="rounded"
        count={pagination.getPageCount()}
        page={pageIndex + 1}
        onChange={(_, page) => pagination.setPageIndex(page - 1)}
        data-testid="table-pages"
      />
    </div>
  );
};
