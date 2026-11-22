import { describe, expect, it } from 'vitest';
import { isSortField, toApiSort } from './sort';

const fields = ['name', 'createdAt'] as const;

describe('toApiSort', () => {
  it('leaves the list unsorted without an order', () => {
    expect(toApiSort({ orderBy: null, fields })).toEqual({});
  });

  it('leaves the list unsorted when the direction is cleared', () => {
    expect(
      toApiSort({ orderBy: { field: 'name', order: null }, fields }),
    ).toEqual({});
  });

  it('leaves the list unsorted for a field the API cannot sort by', () => {
    expect(
      toApiSort({ orderBy: { field: 'phone', order: 'asc' }, fields }),
    ).toEqual({});
  });

  it('passes a sortable field and its direction through', () => {
    expect(
      toApiSort({ orderBy: { field: 'createdAt', order: 'desc' }, fields }),
    ).toEqual({ orderBy: 'createdAt', order: 'desc' });
  });
});

describe('isSortField', () => {
  it.each(['name', 'createdAt'])('accepts %s', (field) => {
    expect(isSortField(fields, field)).toBe(true);
  });

  it.each(['phone', 'actions', ''])('rejects "%s"', (field) => {
    expect(isSortField(fields, field)).toBe(false);
  });
});
