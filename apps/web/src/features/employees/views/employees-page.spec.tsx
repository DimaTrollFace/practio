import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { HeaderSlotOutlet } from '@/shared/ui';
import { sampleEmployees } from '../model/sample-employees';
import { EmployeesPage } from './employees-page';

function bodyRows() {
  const table = screen.getByTestId('employees-table');
  const [, body] = within(table).getAllByRole('rowgroup');
  return within(body).getAllByRole('row');
}

function names() {
  return bodyRows().map(
    (row) => within(row).getAllByRole('cell')[0].textContent,
  );
}

describe('EmployeesPage', () => {
  it('renders the page title into the layout header slot', () => {
    renderWithProviders(
      <>
        <header data-testid="layout-header">
          <HeaderSlotOutlet />
        </header>
        <EmployeesPage />
      </>,
    );

    expect(
      within(screen.getByTestId('layout-header')).getByTestId(
        'employees-title',
      ),
    ).toBeTruthy();
  });

  it('shows one row per employee', () => {
    renderWithProviders(<EmployeesPage />);

    expect(bodyRows()).toHaveLength(sampleEmployees.length);
    expect(names()).toEqual(sampleEmployees.map((e) => e.name));
  });

  it('sorts employees by name', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EmployeesPage />);
    const [nameHeader] = within(
      screen.getByTestId('employees-table'),
    ).getAllByRole('columnheader');

    await user.click(within(nameHeader).getByRole('button'));

    expect(names()).toEqual(
      sampleEmployees.map((e) => e.name).sort((a, b) => a.localeCompare(b)),
    );
  });

  it('only lets name, email and role be sorted', () => {
    renderWithProviders(<EmployeesPage />);
    const headers = within(screen.getByTestId('employees-table')).getAllByRole(
      'columnheader',
    );

    expect(
      headers.map((th) => within(th).queryByRole('button') !== null),
    ).toEqual([true, true, true, false, false]);
  });
});
