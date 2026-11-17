import { describe, expect, it } from 'vitest';
import type { Schema } from 'yup';
import {
  employeesListParamsSchema,
  isEmployeeSortField,
  toEmployeesSort,
} from './employees-list-params';

describe('toEmployeesSort', () => {
  it('leaves the list unsorted without an order', () => {
    expect(toEmployeesSort(null)).toEqual({});
  });

  it('leaves the list unsorted when the direction is cleared', () => {
    expect(toEmployeesSort({ field: 'name', order: null })).toEqual({});
  });

  it('leaves the list unsorted for a field the API cannot sort by', () => {
    expect(toEmployeesSort({ field: 'role', order: 'asc' })).toEqual({});
  });

  it('passes a sortable field and its direction through', () => {
    expect(toEmployeesSort({ field: 'createdAt', order: 'desc' })).toEqual({
      orderBy: 'createdAt',
      order: 'desc',
    });
  });
});

describe('isEmployeeSortField', () => {
  it.each(['name', 'email', 'createdAt'])('accepts %s', (field) => {
    expect(isEmployeeSortField(field)).toBe(true);
  });

  it.each(['role', 'actions', ''])('rejects "%s"', (field) => {
    expect(isEmployeeSortField(field)).toBe(false);
  });
});

// useSchemaSearchParams validates each URL value against its field and falls
// back to the default when the value is invalid.
describe('employeesListParamsSchema', () => {
  // Every field is a schema, not a Reference, as useSchemaSearchParams assumes.
  const field = (key: keyof typeof employeesListParamsSchema.fields) =>
    employeesListParamsSchema.fields[key] as Schema;

  it('defaults to the first page of the smallest page size, unfiltered', () => {
    expect(employeesListParamsSchema.getDefault()).toEqual({
      search: '',
      p: 1,
      t: 10,
      oF: undefined,
      oD: undefined,
      r: undefined,
    });
  });

  it('reads URL strings into typed values', () => {
    expect(field('p').validateSync('3')).toBe(3);
    expect(field('t').validateSync('25')).toBe(25);
    expect(field('search').validateSync('  ada  ')).toBe('ada');
    expect(field('oF').validateSync('email')).toBe('email');
    expect(field('oD').validateSync('desc')).toBe('desc');
    expect(field('r').validateSync('doctor')).toBe('doctor');
  });

  it.each([
    ['p', '0'],
    ['p', '1.5'],
    ['p', 'two'],
    ['t', '30'],
    ['oF', 'role'],
    ['oD', 'up'],
    ['r', 'ghost'],
  ] as const)('rejects %s=%s', (key, value) => {
    expect(() => field(key).validateSync(value)).toThrow();
  });
});
