import type { ListOrder, SortOrder } from './types';

export const SORT_ORDERS = [
  'asc',
  'desc',
] as const satisfies readonly SortOrder[];

/** Whether `field` is one of `fields`, the fields the API sorts by. */
export const isSortField = <F extends string>(
  fields: readonly F[],
  field: string,
): field is F => (fields as readonly string[]).includes(field);

export interface ToApiSortArgs<F extends string> {
  orderBy: ListOrder | null;
  /** Fields the API sorts by. */
  fields: readonly F[];
}

export interface ApiSort<F extends string> {
  orderBy?: F;
  order?: SortOrder;
}

/** The list order as the API takes it; unknown fields or no direction mean unsorted. */
export function toApiSort<F extends string>({
  orderBy,
  fields,
}: ToApiSortArgs<F>): ApiSort<F> {
  if (!orderBy?.order) return {};

  const { field, order } = orderBy;
  if (!isSortField(fields, field)) return {};

  return { orderBy: field, order };
}
