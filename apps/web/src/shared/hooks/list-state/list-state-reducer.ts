import type { ListOrder, ListPagination, ListState } from './types';

export type ListStateAction<F> =
  | { type: 'filtersSet'; payload: Partial<F> }
  | { type: 'paginationSet'; payload: Partial<ListPagination> }
  | { type: 'orderSet'; payload: ListOrder | null };

export const listStateReducer = <F>(
  state: ListState<F>,
  action: ListStateAction<F>,
): ListState<F> => {
  switch (action.type) {
    // New filters or a new order change the result set, so go back to page 1.
    case 'filtersSet':
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
        pagination: { ...state.pagination, page: 1 },
      };
    case 'orderSet':
      return {
        ...state,
        orderBy: action.payload,
        pagination: { ...state.pagination, page: 1 },
      };
    case 'paginationSet':
      return {
        ...state,
        pagination: { ...state.pagination, ...action.payload },
      };
    default:
      return state;
  }
};
