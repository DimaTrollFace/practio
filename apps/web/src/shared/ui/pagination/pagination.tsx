import { MenuItem, Pagination as MuiPagination, Select } from '@mui/material';
import { useId } from 'react';
import { useTranslate } from '@/shared/i18n';
import styles from './pagination.module.scss';

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export interface PaginationProps {
  /** One-based number of the current page. */
  page: number;
  /** Items per page. */
  take: number;
  /** Total number of items across all pages. */
  count: number;
  onPageChange: (page: number) => void;
  onTakeChange: (take: number) => void;
  pageSizeOptions?: number[];
}

/**
 * Page-size select on the left, page buttons on the right. Holds no state and
 * knows nothing about where the items come from: a table, a card list or a
 * server query all pass the same props.
 */
export const Pagination = ({
  page,
  take,
  count,
  onPageChange,
  onTakeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
}: PaginationProps) => {
  const { t } = useTranslate();
  const labelId = useId();
  const pageCount = Math.ceil(count / take);

  return (
    <div className={styles.root}>
      <div className={styles.pageSize}>
        <span id={labelId}>{t('pagination-page-size')}</span>
        <Select
          size="small"
          className={styles.select}
          value={take}
          onChange={(event) => onTakeChange(Number(event.target.value))}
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
        page={page}
        onChange={(_, next) => onPageChange(next)}
        data-testid="pagination-pages"
      />
    </div>
  );
};
