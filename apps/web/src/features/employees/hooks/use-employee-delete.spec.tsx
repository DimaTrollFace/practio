import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { sessionApi, type CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { renderWithProviders } from '@/test/render';
import { loadCurrentUser } from '@/test/session';
import { setupUser } from '@/test/user';
import { employeesApi } from '../api/employees-api';
import { useEmployeeDelete } from './use-employee-delete';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const employee = { id: 'u1', name: 'Ada Lovelace' };

const admin: CurrentUser = {
  id: 'me',
  email: 'admin@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'admin',
};

interface Answers {
  currentUser?: CurrentUser;
  /** Status of DELETE /api/users/u1, or 'network' for a failed request. */
  deleteStatus?: number | 'network';
  /** `code` in the error body of a failed delete. */
  deleteCode?: string;
}

function respond({
  currentUser = admin,
  deleteStatus = 204,
  deleteCode,
}: Answers = {}) {
  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    if (new URL(request.url).pathname === '/api/auth/me') {
      return jsonResponse(currentUser);
    }
    if (deleteStatus === 'network') throw new TypeError('Failed to fetch');
    if (deleteStatus !== 204) {
      const body = { statusCode: deleteStatus, code: deleteCode };
      return jsonResponse(body, deleteStatus);
    }
    return new Response(null, { status: 204 });
  });
}

const deleteRequests = () =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === 'DELETE');

// The hook with the plainest button, as each caller renders its own.
function Harness({ onDeleted }: { onDeleted?: () => void }) {
  const { isDeleteAllowed, onDelete, dialog } = useEmployeeDelete({
    employee,
    onDeleted,
  });

  return (
    <>
      <button
        data-testid="delete"
        disabled={!isDeleteAllowed}
        onClick={onDelete}
      />
      {dialog}
    </>
  );
}

async function renderSignedIn(answers?: Answers) {
  respond(answers);
  await loadCurrentUser();
  const onDeleted = vi.fn();
  renderWithProviders(<Harness onDeleted={onDeleted} />);
  return { onDeleted };
}

const deleteButton = () => screen.getByTestId<HTMLButtonElement>('delete');

async function confirmDelete() {
  const user = setupUser();
  await user.click(deleteButton());
  await user.click(await screen.findByTestId('confirm-dialog-agree'));
}

describe('useEmployeeDelete', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(employeesApi.util.resetApiState());
    store.dispatch(sessionApi.util.resetApiState());
  });

  describe('isDeleteAllowed', () => {
    it('is false until the signed-in user loads', () => {
      fetchMock.mockImplementation(
        () => new Promise<Response>(() => undefined),
      );
      renderWithProviders(<Harness />);

      expect(deleteButton().disabled).toBe(true);
    });

    it('is true for a role that may write employees', async () => {
      await renderSignedIn();

      expect(deleteButton().disabled).toBe(false);
    });

    it('is false for a role that may only read employees', async () => {
      await renderSignedIn({ currentUser: { ...admin, role: 'doctor' } });

      expect(deleteButton().disabled).toBe(true);
    });

    it("is false on the signed-in user's own account", async () => {
      await renderSignedIn({ currentUser: { ...admin, id: employee.id } });

      expect(deleteButton().disabled).toBe(true);
    });
  });

  it('asks first and sends nothing when declined', async () => {
    const user = setupUser();
    const { onDeleted } = await renderSignedIn();

    await user.click(deleteButton());
    await user.click(await screen.findByTestId('confirm-dialog-decline'));

    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
    expect(deleteRequests()).toHaveLength(0);
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('deletes on agree, confirms and calls onDeleted', async () => {
    const { onDeleted } = await renderSignedIn();

    await confirmDelete();

    expect(await screen.findByText('employee-deleted')).toBeTruthy();
    expect(new URL(deleteRequests()[0].url).pathname).toBe('/api/users/u1');
    expect(onDeleted).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });

  it.each([
    [
      'a refused self-delete',
      { deleteStatus: 409, deleteCode: 'user-self-delete' },
      'employee-delete-self',
    ],
    [
      'an employee with appointments',
      { deleteStatus: 409, deleteCode: 'user-has-appointments' },
      'employee-delete-has-appointments',
    ],
    ['a server error', { deleteStatus: 500 }, 'employee-delete-failed'],
    ['a network error', { deleteStatus: 'network' }, 'employee-delete-failed'],
  ] as const)('explains %s and stays', async (_label, answers, message) => {
    const { onDeleted } = await renderSignedIn(answers);

    await confirmDelete();

    expect(await screen.findByText(message)).toBeTruthy();
    expect(onDeleted).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
  });
});
