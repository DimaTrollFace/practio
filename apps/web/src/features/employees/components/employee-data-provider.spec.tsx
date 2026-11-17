import { act, renderHook } from '@testing-library/react';
import { Role } from '@practio/permissions';
import type { ReactNode } from 'react';
import { MemoryRouter, useLocation, useNavigationType } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useListStateContext } from '@/shared/list-state';
import type { EmployeesListFilters } from '../model/employees-list-params';
import { EmployeeDataProvider } from './employee-data-provider';

function renderAt(url: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[url]}>
      <EmployeeDataProvider>{children}</EmployeeDataProvider>
    </MemoryRouter>
  );

  return renderHook(
    () => ({
      ...useListStateContext<EmployeesListFilters>(),
      params: Object.fromEntries(new URLSearchParams(useLocation().search)),
      navigationType: useNavigationType(),
    }),
    { wrapper },
  );
}

describe('EmployeeDataProvider', () => {
  it('starts on the first page, unfiltered and unsorted, for a bare URL', () => {
    const { result } = renderAt('/employees');

    expect(result.current.state).toEqual({
      filters: { search: '', role: null },
      pagination: { page: 1, take: 10 },
      orderBy: null,
    });
    expect(result.current.hasFilters).toBe(false);
  });

  it('seeds the list state from the URL', () => {
    const { result } = renderAt(
      '/employees?search=ada&p=2&t=25&oF=email&oD=desc&r=doctor',
    );

    expect(result.current.state).toEqual({
      filters: { search: 'ada', role: 'doctor' },
      pagination: { page: 2, take: 25 },
      orderBy: { field: 'email', order: 'desc' },
    });
    expect(result.current.hasFilters).toBe(true);
  });

  it('falls back to defaults for invalid URL values', () => {
    const { result } = renderAt('/employees?p=0&t=30&oF=role&oD=up&r=ghost');

    expect(result.current.state).toEqual({
      filters: { search: '', role: null },
      pagination: { page: 1, take: 10 },
      orderBy: null,
    });
  });

  it('keeps a sorted field without a direction as unsorted', () => {
    const { result } = renderAt('/employees?oF=name');

    expect(result.current.state.orderBy).toEqual({
      field: 'name',
      order: null,
    });
  });

  it('writes list-state changes to the URL', () => {
    const { result } = renderAt('/employees');

    // Filters and order reset the page, so the page is set last.
    act(() => result.current.setFilters({ search: 'grace', role: Role.Nurse }));
    act(() => result.current.setOrder({ field: 'createdAt', order: 'desc' }));
    act(() => result.current.setPagination({ page: 3, take: 50 }));

    expect(result.current.params).toEqual({
      search: 'grace',
      r: 'nurse',
      p: '3',
      t: '50',
      oF: 'createdAt',
      oD: 'desc',
    });
  });

  it('replaces the history entry instead of pushing one', () => {
    const { result } = renderAt('/employees');

    act(() => result.current.setFilters({ search: 'grace' }));

    expect(result.current.params.search).toBe('grace');
    expect(result.current.navigationType).toBe('REPLACE');
  });

  it('drops values equal to the defaults from the URL', () => {
    const { result } = renderAt('/employees?search=ada&p=2&t=25&r=doctor');

    act(() => result.current.resetFilters());
    act(() => result.current.setPagination({ page: 1, take: 10 }));

    expect(result.current.params).toEqual({});
  });

  it('keeps search params the list does not own', () => {
    const { result } = renderAt('/employees?tab=archived');

    act(() => result.current.setFilters({ search: 'grace' }));

    expect(result.current.params).toEqual({ tab: 'archived', search: 'grace' });
  });
});
