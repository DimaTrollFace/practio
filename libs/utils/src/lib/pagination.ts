// Page math for one-based pages of `take` items over `count` items in total.
// Pure functions, so the UI and the API agree on the same numbers. Arguments
// are named, because `page`, `take` and `count` are all numbers and easy to
// swap by position.

export interface PageParams {
  /** One-based number of the page. */
  page: number;
  /** Items per page. */
  take: number;
}

export interface PageCountParams {
  /** Total number of items across all pages. */
  count: number;
  /** Items per page. */
  take: number;
}

export interface PageRangeParams extends PageParams {
  /** Total number of items across all pages. */
  count: number;
}

export interface PageRange {
  /** One-based position of the first item on the page; 0 when empty. */
  from: number;
  /** One-based position of the last item on the page; 0 when empty. */
  to: number;
}

/** Number of pages needed for `count` items; 0 when there are no items. */
export const getPageCount = ({ count, take }: PageCountParams): number =>
  take > 0 && count > 0 ? Math.ceil(count / take) : 0;

/** Number of items before the first item of `page` (the API's `offset`). */
export const getPageOffset = ({ page, take }: PageParams): number =>
  Math.max(0, (page - 1) * take);

/**
 * Positions of the first and last item on `page`, e.g. 21 and 25 for page 3
 * of 25 items at 10 per page. Both are 0 when the page is empty, including
 * when the page size is not positive (as `getPageCount` gives 0 pages).
 */
export const getPageRange = ({
  page,
  take,
  count,
}: PageRangeParams): PageRange => {
  const offset = getPageOffset({ page, take });
  if (take <= 0 || offset >= count) return { from: 0, to: 0 };
  return { from: offset + 1, to: Math.min(offset + take, count) };
};
