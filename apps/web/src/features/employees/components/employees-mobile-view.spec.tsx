import { screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routes } from '@/shared/router';
import { renderWithProviders } from '@/test/render';
import type { Employee } from '../types/employee';
import { EmployeesMobileView } from './employees-mobile-view';

// Deliberately not in name order: the server sorts, the view must not.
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

function renderView() {
  // The edit button is a router link.
  renderWithProviders(
    <MemoryRouter>
      <EmployeesMobileView employees={employees} />
    </MemoryRouter>,
  );
}

const cards = () => screen.getAllByTestId('employee-card');

describe('EmployeesMobileView', () => {
  it('shows one card per employee in the order it is given', () => {
    renderView();

    expect(
      cards().map(
        (card) => within(card).getByTestId('template-user-name').textContent,
      ),
    ).toEqual(['Grace Hopper', 'Ada Lovelace']);
  });

  it('shows the email, role and join date on the card', () => {
    renderView();
    const [grace] = cards();

    expect(grace.querySelector('a[href^="mailto:"]')?.getAttribute('href')).toBe(
      'mailto:grace@example.com',
    );
    expect(within(grace).getByTestId('employee-card-role')).toBeTruthy();
    expect(grace.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-01-02T03:04:05.000Z',
    );
  });

  it('links edit to the employee and offers delete', () => {
    renderView();
    const [, ada] = cards();

    expect(within(ada).getByTestId('employee-edit').getAttribute('href')).toBe(
      routes.employees.detail.general.$buildPath({ params: { id: 'u2' } }),
    );
    expect(within(ada).getByTestId('employee-delete')).toBeTruthy();
  });
});
