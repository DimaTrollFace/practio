import { Role } from '@practio/permissions';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCallback, useMemo } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ListStateProvider, useListState } from '@/shared/list-state';
import { renderWithProviders } from '@/test/render';
import type { EmployeesListFilters } from '../model/employees-list-params';
import { EmployeesFilters } from './employees-filters';

const EMPTY: EmployeesListFilters = { search: '', role: null };

const onSetFilters = vi.fn();

// Spies on setFilters, so a test can count the applies.
function Harness({ initial }: { initial: EmployeesListFilters }) {
  const methods = useListState<EmployeesListFilters>({
    filters: initial,
    defaultFilters: EMPTY,
    pagination: { take: 10 },
  });
  const { setFilters } = methods;

  const spiedSetFilters = useCallback(
    (filters: Partial<EmployeesListFilters>) => {
      onSetFilters(filters);
      setFilters(filters);
    },
    [setFilters],
  );
  const value = useMemo(
    () => ({ ...methods, setFilters: spiedSetFilters }),
    [methods, spiedSetFilters],
  );

  return (
    <ListStateProvider value={value}>
      <output data-testid="applied">
        {JSON.stringify(methods.state.filters)}
      </output>
      <button
        type="button"
        data-testid="outside-set"
        onClick={() => setFilters({ search: 'from-url' })}
      />
      <EmployeesFilters />
    </ListStateProvider>
  );
}

function renderFilters(initial: EmployeesListFilters = EMPTY) {
  const user = userEvent.setup();
  renderWithProviders(<Harness initial={initial} />);
  return user;
}

const applied = (): EmployeesListFilters =>
  JSON.parse(screen.getByTestId('applied').textContent ?? '{}');

const searchInput = () =>
  within(screen.getByTestId('employees-search')).getByRole(
    'textbox',
  ) as HTMLInputElement;

const roleInput = () =>
  within(screen.getByTestId('employees-role')).getByRole(
    'combobox',
  ) as HTMLInputElement;

const clearButton = () =>
  screen.getByTestId('filter-panel-clear') as HTMLButtonElement;

describe('EmployeesFilters', () => {
  beforeEach(() => onSetFilters.mockReset());

  it('enables Clear once the search is typed, before it is applied', async () => {
    const user = renderFilters();

    expect(clearButton().disabled).toBe(true);

    await user.type(searchInput(), 'ada');

    expect(clearButton().disabled).toBe(false);
    expect(applied()).toEqual(EMPTY);
  });

  it('applies the search on Enter', async () => {
    const user = renderFilters();

    await user.type(searchInput(), 'ada{Enter}');

    expect(applied().search).toBe('ada');
    expect(onSetFilters).toHaveBeenCalledTimes(1);
  });

  it('applies the search when the field loses focus', async () => {
    const user = renderFilters();

    await user.type(searchInput(), 'ada');
    await user.tab();

    expect(applied().search).toBe('ada');
  });

  it('applies nothing when the value matches the applied one', async () => {
    const user = renderFilters({ search: 'ada', role: null });

    await user.click(searchInput());
    await user.keyboard('{Enter}');
    await user.tab();

    expect(onSetFilters).not.toHaveBeenCalled();
  });

  it('applies a picked role at once', async () => {
    const user = renderFilters();

    await user.click(roleInput());
    await user.click(screen.getByRole('option', { name: 'role-doctor' }));

    expect(applied().role).toBe(Role.Doctor);
  });

  it('clears the draft and the applied filters', async () => {
    const user = renderFilters({ search: 'ada', role: Role.Nurse });

    expect(searchInput().value).toBe('ada');

    await user.click(clearButton());

    expect(applied()).toEqual(EMPTY);
    expect(searchInput().value).toBe('');
    expect(roleInput().value).toBe('');
  });

  it('shows filters applied from outside the form', async () => {
    const user = renderFilters();

    await user.click(screen.getByTestId('outside-set'));

    expect(searchInput().value).toBe('from-url');
  });
});
