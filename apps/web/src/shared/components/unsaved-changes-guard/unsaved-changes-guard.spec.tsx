import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createMemoryRouter,
  RouterProvider,
  useNavigate,
  type NavigateOptions,
} from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import {
  LEAVE_WITHOUT_ASKING,
  UnsavedChangesGuard,
} from './unsaved-changes-guard';

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

function GoTo({ to, options }: { to: string; options?: NavigateOptions }) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      data-testid="go"
      onClick={() => void navigate(to, options)}
    >
      go
    </button>
  );
}

// A form page guarded by `when`, with one way out set by `to` and `options`.
function renderGuard({
  isBlocking,
  to = '/elsewhere',
  options,
}: {
  isBlocking: boolean;
  to?: string;
  options?: NavigateOptions;
}) {
  const router = createMemoryRouter(
    [
      {
        path: '/form',
        element: (
          <>
            <UnsavedChangesGuard isBlocking={isBlocking} />
            <GoTo to={to} options={options} />
          </>
        ),
      },
      { path: '/elsewhere', element: <div /> },
    ],
    { initialEntries: ['/form'] },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const leave = () => screen.getByTestId('go');

describe('UnsavedChangesGuard', () => {
  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it('asks before leaving, and stays on Keep editing', async () => {
    const user = userEvent.setup();
    const router = renderGuard({ isBlocking: true });

    await user.click(leave());
    expect(await screen.findByTestId('unsaved-changes-dialog')).toBeTruthy();

    await user.click(screen.getByTestId('unsaved-changes-stay'));

    await waitFor(() =>
      expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull(),
    );
    expect(router.state.location.pathname).toBe('/form');
  });

  it('leaves on Discard and leave', async () => {
    const user = userEvent.setup();
    const router = renderGuard({ isBlocking: true });

    await user.click(leave());
    await user.click(await screen.findByTestId('unsaved-changes-leave'));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/elsewhere'),
    );
  });

  it('lets a navigation through when there is nothing to lose', async () => {
    const user = userEvent.setup();
    const router = renderGuard({ isBlocking: false });

    await user.click(leave());

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/elsewhere'),
    );
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
  });

  it('lets a navigation marked LEAVE_WITHOUT_ASKING through', async () => {
    const user = userEvent.setup();
    const router = renderGuard({
      isBlocking: true,
      options: { state: LEAVE_WITHOUT_ASKING },
    });

    await user.click(leave());

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/elsewhere'),
    );
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
  });

  it('ignores a change of the query string on the same page', async () => {
    const user = userEvent.setup();
    const router = renderGuard({ isBlocking: true, to: '/form?tab=2' });

    await user.click(leave());

    await waitFor(() => expect(router.state.location.search).toBe('?tab=2'));
    expect(screen.queryByTestId('unsaved-changes-dialog')).toBeNull();
  });
});
