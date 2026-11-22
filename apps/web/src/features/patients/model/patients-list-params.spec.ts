import { describe, expect, it } from 'vitest';
import {
  patientsListParamsSchema,
  toPatientsSort,
} from './patients-list-params';

describe('toPatientsSort', () => {
  it('passes a sortable field with its direction', () => {
    expect(toPatientsSort({ field: 'dateOfBirth', order: 'desc' })).toEqual({
      orderBy: 'dateOfBirth',
      order: 'desc',
    });
  });

  it('leaves the list unsorted for an unknown field or no direction', () => {
    expect(toPatientsSort({ field: 'phone', order: 'asc' })).toEqual({});
    expect(toPatientsSort({ field: 'name', order: null })).toEqual({});
    expect(toPatientsSort(null)).toEqual({});
  });
});

describe('patientsListParamsSchema', () => {
  it('takes a gender id only when it is a uuid', () => {
    const id = '0b8f8d5e-6c1a-4e5e-9a43-3f7c2d1e0a9b';

    expect(patientsListParamsSchema.isValidSync({ g: id })).toBe(true);
    expect(patientsListParamsSchema.isValidSync({ g: 'female' })).toBe(false);
  });
});
