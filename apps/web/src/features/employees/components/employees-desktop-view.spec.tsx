import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import {
  type ListOrder,
  ListStateProvider,
  useListState,
} from '@/shared/list-state';
import { renderWithProviders } from '@/test/render';
import type { EmployeesListFilters } from '../model/employees-list-params';
import type { Employee } from '../types/employee';
import { EmployeesDesktopView } from './employees-desktop-view';

// Deliberately not in name order: the server sorts, the table must not.
const employees: Employee[] = [
  {
    id: 'u1',
    name: 'Grace Hopper',
    email: 'grace@example.com',
    role: 'doctor',
    createdAt: '2026-01-02T03:04:05.000Z',
  },
  {
    id: 'u2',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'nurse',
    createdAt: '2026-02-03T04:05:06.000Z',
  },
];

// Column order from use-employees-columns.
const NAME = 0;
const EMAIL = 1;
const ROLE = 2;
const JOINED = 3;
const ACTIONS = 4;

function Harness({ orderBy }: { orderBy: ListOrder | null }) {
  const methods = useListState<EmployeesListFilters>({
    filters: { search: '', role: null },
    pagination: { take: 10 },
    orderBy,
  });

  return (
    <ListStateProvider value={methods}>
      <output data-testid="order">
        {JSON.stringify(methods.state.orderBy)}
      </output>
      <EmployeesDesktopView employees={employees} />
    </ListStateProvider>
  );
}

function renderTable(orderBy: ListOrder | null = null) {
  // The edit button is a router link.
  renderWithProviders(
    <MemoryRouter>
      <Harness orderBy={orderBy} />
    </MemoryRouter>,
  );
}

const header = (index: number) => screen.getAllByRole('columnheader')[index];

const listOrder = () =>
  JSON.parse(screen.getByTestId('order').textContent ?? 'null');

function rowNames(): string[] {
  const [, body] = screen.getAllByRole('rowgroup');
  return within(body)
    .getAllByRole('row')
    .map(
      (row) => within(row).getByTestId('template-user-name').textContent ?? '',
    );
}

describe('EmployeesDesktopView', () => {
  it('keeps the row order it is given', () => {
    renderTable({ field: 'name', order: 'asc' });

    expect(rowNames()).toEqual(['Grace Hopper', 'Ada Lovelace']);
  });

  it('shows the list-state order in the header', () => {
    renderTable({ field: 'email', order: 'desc' });

    expect(header(EMAIL).getAttribute('aria-sort')).toBe('descending');
    expect(header(NAME).hasAttribute('aria-sort')).toBe(false);
  });

  it('shows no sorted header for a field the API cannot sort by', () => {
    renderTable({ field: 'role', order: 'asc' });

    for (const index of [NAME, EMAIL, ROLE, JOINED]) {
      expect(header(index).hasAttribute('aria-sort')).toBe(false);
    }
  });

  it('writes header clicks to list-state: ascending, descending, then off', async () => {
    const user = userEvent.setup();
    renderTable();
    const toggle = () => within(header(NAME)).getByRole('button');

    await user.click(toggle());
    expect(listOrder()).toEqual({ field: 'name', order: 'asc' });
    expect(header(NAME).getAttribute('aria-sort')).toBe('ascending');

    await user.click(toggle());
    expect(listOrder()).toEqual({ field: 'name', order: 'desc' });
    expect(header(NAME).getAttribute('aria-sort')).toBe('descending');

    await user.click(toggle());
    expect(listOrder()).toEqual({ field: 'name', order: null });
    expect(header(NAME).hasAttribute('aria-sort')).toBe(false);
  });

  it('replaces the sort when another column is clicked', async () => {
    const user = userEvent.setup();
    renderTable({ field: 'name', order: 'desc' });

    await user.click(within(header(EMAIL)).getByRole('button'));

    expect(listOrder()).toEqual({ field: 'email', order: 'asc' });
    expect(header(NAME).hasAttribute('aria-sort')).toBe(false);
  });

  it('offers no sort on the role and actions columns', () => {
    renderTable();

    expect(within(header(ROLE)).queryByRole('button')).toBeNull();
    expect(within(header(ACTIONS)).queryByRole('button')).toBeNull();
    expect(within(header(JOINED)).queryByRole('button')).not.toBeNull();
  });

  it('pins the actions column to the end', () => {
    renderTable();

    expect(header(ACTIONS).getAttribute('data-pinned')).toBe('end');
    expect(header(NAME).hasAttribute('data-pinned')).toBe(false);
  });
});
