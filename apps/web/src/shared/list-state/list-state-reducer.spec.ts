import { describe, expect, it } from 'vitest';
import { listStateReducer } from './list-state-reducer';
import type { ListState } from './types';

type Filters = { search: string; status: string };

const state: ListState<Filters> = {
  filters: { search: '', status: 'all' },
  pagination: { page: 3, take: 10 },
  orderBy: { field: 'name', order: 'asc' },
};

describe('listStateReducer', () => {
  it('merges filters and goes back to page 1', () => {
    const next = listStateReducer(state, {
      type: 'filtersSet',
      payload: { search: 'ann' },
    });

    expect(next.filters).toEqual({ search: 'ann', status: 'all' });
    expect(next.pagination).toEqual({ page: 1, take: 10 });
  });

  it('replaces the order and goes back to page 1', () => {
    const next = listStateReducer(state, {
      type: 'orderSet',
      payload: { field: 'age', order: 'desc' },
    });

    expect(next.orderBy).toEqual({ field: 'age', order: 'desc' });
    expect(next.pagination.page).toBe(1);
  });

  it('merges pagination without touching the rest', () => {
    const next = listStateReducer(state, {
      type: 'paginationSet',
      payload: { take: 25 },
    });

    expect(next.pagination).toEqual({ page: 3, take: 25 });
    expect(next.filters).toBe(state.filters);
  });
});
