import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { HeaderSlotOutlet } from '@/shared/ui';
import { renderWithProviders } from '@/test/render';
import { EmployeeShell } from './employee-shell';

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

// The employee page on top of the given history; the list is a stub.
function renderShell(history: string[]) {
  const router = createMemoryRouter(
    [
      { path: '/employees', element: <div data-testid="employees-list" /> },
      {
        path: '/employees/:id/*',
        element: (
          <>
            <HeaderSlotOutlet />
            <EmployeeShell title="Ada Lovelace" employeeId="42">
              <div />
            </EmployeeShell>
          </>
        ),
      },
    ],
    { initialEntries: history, initialIndex: history.length - 1 },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

describe('EmployeeShell', () => {
  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it('goes back to the list with the filters it had', async () => {
    const user = userEvent.setup();
    const router = renderShell([
      '/employees?search=ada&p=2',
      '/employees/42/general',
    ]);

    await user.click(await screen.findByTestId('employee-back'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
    expect(router.state.location.search).toBe('?search=ada&p=2');
    expect(router.state.historyAction).toBe('POP');
  });

  it('opens the list when the employee page was opened directly', async () => {
    const user = userEvent.setup();
    const router = renderShell(['/employees/42/general']);

    await user.click(await screen.findByTestId('employee-back'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/employees'),
    );
    expect(router.state.location.search).toBe('');
  });
});
