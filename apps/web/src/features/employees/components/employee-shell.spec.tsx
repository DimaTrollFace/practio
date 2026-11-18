import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HeaderSlotOutlet } from '@/shared/ui';
import { renderWithProviders } from '@/test/render';
import { EmployeeShell } from './employee-shell';

describe('EmployeeShell', () => {
  it('links back to the employees list', async () => {
    renderWithProviders(
      <MemoryRouter initialEntries={['/employees/42/schedules']}>
        <HeaderSlotOutlet />
        <EmployeeShell title="Ada Lovelace" employeeId="42">
          <div />
        </EmployeeShell>
      </MemoryRouter>,
    );

    const back = await screen.findByTestId('employee-back');
    expect(back.getAttribute('href')).toBe('/employees');
  });
});
