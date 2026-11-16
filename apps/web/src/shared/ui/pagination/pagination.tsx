import { MenuItem, Pagination as MuiPagination, Select } from '@mui/material';
import { useId } from 'react';
import { useTranslate } from '@/shared/i18n';
import styles from './pagination.module.scss';

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export interface PaginationProps {
  /** Zero-based index of the current page. */
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  onPageIndexChange: (pageIndex: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
}

/**
 * Page-size select on the left, page buttons on the right. Holds no state and
 * knows nothing about where the items come from: a table, a card list or a
 * server query all pass the same props.
 */
export const Pagination = ({
  pageIndex,
  pageSize,
  pageCount,
  onPageIndexChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
}: PaginationProps) => {
  const { t } = useTranslate();
  const labelId = useId();

  return (
    <div className={styles.root}>
      <div className={styles.pageSize}>
        <span id={labelId}>{t('pagination-page-size')}</span>
        <Select
          size="small"
          className={styles.select}
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
          inputProps={{ 'aria-labelledby': labelId }}
          data-testid="pagination-page-size"
        >
          {pageSizeOptions.map((option) => (
            <MenuItem key={option} value={option}>
              {option}
            </MenuItem>
          ))}
        </Select>
      </div>
      <MuiPagination
        className={styles.pages}
        color="primary"
        shape="rounded"
        count={pageCount}
        page={pageIndex + 1}
        onChange={(_, page) => onPageIndexChange(page - 1)}
        data-testid="pagination-pages"
      />
    </div>
  );
};
