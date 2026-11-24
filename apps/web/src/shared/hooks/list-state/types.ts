export interface ListPagination {
  page: number;
  take: number;
}

export type SortOrder = 'asc' | 'desc';

export interface ListOrder {
  field: string;
  order: SortOrder | null;
}

export interface ListState<F> {
  filters: F;
  pagination: ListPagination;
  orderBy: ListOrder | null;
}

export interface UseListStateOptions<F> {
  filters: F;
  /** Values `resetFilters` restores. Each missing key defaults to its value in `filters`. */
  defaultFilters?: Partial<F>;
  pagination: Partial<ListPagination> & Pick<ListPagination, 'take'>;
  orderBy?: ListOrder | null;
}

export interface UseListStateReturn<F> {
  state: ListState<F>;
  setFilters: (filters: Partial<F>) => void;
  resetFilters: () => void;
  setPagination: (pagination: Partial<ListPagination>) => void;
  setOrder: (order: ListOrder) => void;
  /** True when the filters differ from the default filters. */
  isFiltered: boolean;
}
