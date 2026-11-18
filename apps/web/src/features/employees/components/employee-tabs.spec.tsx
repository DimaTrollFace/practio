import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { EmployeeTabs } from './employee-tabs';

function renderTabs({ url, employeeId }: { url: string; employeeId?: string }) {
  renderWithProviders(
    <MemoryRouter initialEntries={[url]}>
      <EmployeeTabs employeeId={employeeId} />
    </MemoryRouter>,
  );
}

const general = () => screen.getByTestId('employee-tab-general');
const schedules = () => screen.getByTestId('employee-tab-schedules');

describe('EmployeeTabs', () => {
  it('links both tabs to the employee', () => {
    renderTabs({ url: '/employees/42/general', employeeId: '42' });

    expect(general().getAttribute('href')).toBe('/employees/42/general');
    expect(schedules().getAttribute('href')).toBe('/employees/42/schedules');
  });

  it.each([
    ['/employees/42/general', 'general'],
    ['/employees/42/schedules', 'schedules'],
  ])('selects the tab of %s', (url, tab) => {
    renderTabs({ url, employeeId: '42' });

    expect(general().getAttribute('aria-selected')).toBe(
      String(tab === 'general'),
    );
    expect(schedules().getAttribute('aria-selected')).toBe(
      String(tab === 'schedules'),
    );
  });

  it('allows only General while the employee is being created', () => {
    renderTabs({ url: '/employees/new' });

    expect(general().getAttribute('aria-selected')).toBe('true');
    expect(schedules().getAttribute('aria-disabled')).toBe('true');
  });
});
