import { MenuItem, Pagination as MuiPagination, Select } from '@mui/material';
import { getPageCount, getPageRange } from '@practio/utils';
import clsx from 'clsx';
import { type ComponentProps, useId } from 'react';
import { useTranslate } from '@/shared/i18n';
import styles from './pagination.module.scss';

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export type PaginationProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** One-based number of the current page. */
  page: number;
  /** Items per page. */
  take: number;
  /** Total number of items across all pages. */
  count: number;
  onPageChange: (page: number) => void;
  onTakeChange: (take: number) => void;
  pageSizeOptions?: number[];
};

/**
 * Page size and the shown range ("11–20 of 42") on the left, page buttons on
 * the right. Holds no state and knows nothing about where the items come
 * from: a table, a card list or a server query all pass the same props.
 *
 * Controls that would do nothing are hidden: page buttons when everything
 * fits on one page, and the page-size select when even the smallest size
 * holds every item. The range stays, so the total is always visible. With no
 * items there is nothing to page, so nothing is rendered.
 */
export const Pagination = ({
  page,
  take,
  count,
  onPageChange,
  onTakeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  className,
  ...rest
}: PaginationProps) => {
  const { t } = useTranslate();
  const labelId = useId();

  if (count === 0) return null;

  const pageCount = getPageCount({ count, take });
  const { from, to } = getPageRange({ page, take, count });
  const isTakeChangeable = count > Math.min(...pageSizeOptions);

  return (
    <div {...rest} className={clsx(styles.root, className)}>
      <div className={styles.summary}>
        {isTakeChangeable && (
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
        )}
        <span className={styles.range} data-testid="pagination-range">
          {t('pagination-range', { from, to, count })}
        </span>
      </div>
      {pageCount > 1 && (
        <MuiPagination
          className={styles.pages}
          color="primary"
          shape="rounded"
          count={pageCount}
          page={page}
          onChange={(_, next) => onPageChange(next)}
          data-testid="pagination-pages"
        />
      )}
    </div>
  );
};
