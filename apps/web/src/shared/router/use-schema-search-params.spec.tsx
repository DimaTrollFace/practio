import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import * as yup from 'yup';
import { useSchemaSearchParams } from './use-schema-search-params';

const schema = yup.object({
  page: yup.number().integer().min(1).default(1),
  search: yup.string(),
  active: yup.boolean(),
  ids: yup.array(yup.number().required()),
  roles: yup.array(yup.string().required()).default([]),
});

const renderAt = (url: string) => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  );

  return renderHook(
    () => ({
      ...useSchemaSearchParams(schema),
      search: new URLSearchParams(useLocation().search),
    }),
    { wrapper },
  );
};

describe('useSchemaSearchParams', () => {
  it('returns the schema defaults when the URL is empty', () => {
    const { result } = renderAt('/');

    const expected = {
      page: 1,
      search: undefined,
      active: undefined,
      ids: undefined,
      roles: [],
    };

    expect(result.current.queryParams).toEqual(expected);
    expect(result.current.defaultValues).toEqual(expected);
  });

  it('parses scalars and repeated keys into typed values', () => {
    const { result } = renderAt(
      '/?page=3&search=ann&active=true&ids=1&ids=2&roles=admin',
    );

    expect(result.current.queryParams).toEqual({
      page: 3,
      search: 'ann',
      active: true,
      ids: [1, 2],
      roles: ['admin'],
    });
  });

  it('falls back to the default for invalid values', () => {
    const { result } = renderAt('/?page=abc&ids=x');

    expect(result.current.queryParams.page).toBe(1);
    expect(result.current.queryParams.ids).toBeUndefined();
  });

  it('ignores params that are not in the schema', () => {
    const { result } = renderAt('/?foo=bar&page=2');

    expect(result.current.queryParams).not.toHaveProperty('foo');

    act(() => result.current.setParams({ page: 4 }));

    expect(result.current.search.get('foo')).toBe('bar');
    expect(result.current.search.get('page')).toBe('4');
  });

  it('removes empty values from the URL', () => {
    const { result } = renderAt('/?page=2&search=ann&active=false&ids=1');

    act(() =>
      result.current.setParams({
        page: undefined,
        search: '',
        active: null,
        ids: [],
      }),
    );

    expect(result.current.search.toString()).toBe('');
    expect(result.current.queryParams.page).toBe(1);
  });

  it('removes values equal to the default', () => {
    const { result } = renderAt('/?page=2');

    act(() => result.current.setParams({ page: 1, roles: [] }));

    expect(result.current.search.toString()).toBe('');
  });

  it('writes arrays as repeated keys, replacing the old values', () => {
    const { result } = renderAt('/?roles=admin&roles=owner');

    act(() => result.current.setParams({ roles: ['doctor', 'nurse'] }));

    expect(result.current.search.getAll('roles')).toEqual(['doctor', 'nurse']);
    expect(result.current.queryParams.roles).toEqual(['doctor', 'nurse']);
  });

  it('leaves fields that are not in the patch untouched', () => {
    const { result } = renderAt('/?search=ann&page=2');

    act(() => result.current.setParams({ active: true }));

    expect(result.current.queryParams).toMatchObject({
      search: 'ann',
      page: 2,
      active: true,
    });
  });

  it('applies several calls in one act', () => {
    const { result } = renderAt('/');

    act(() => {
      result.current.setParams({ search: 'ann' });
      result.current.setParams({ page: 5 });
    });

    expect(result.current.queryParams).toMatchObject({
      search: 'ann',
      page: 5,
    });
  });
});
