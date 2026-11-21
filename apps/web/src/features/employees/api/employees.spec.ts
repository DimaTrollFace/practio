import { Role } from '@practio/permissions';
import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { sessionApi } from '@/shared/session';
import { store } from '@/shared/store';
import { employeesApi, type EmployeesQuery } from './employees';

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

async function fetchEmployees(query: EmployeesQuery) {
  const request = store.dispatch(
    employeesApi.endpoints.employees.initiate(query),
  );
  const result = await request;
  request.unsubscribe();
  return result;
}

function requestedUrl(): URL {
  const [input] = fetchMock.mock.calls[0];
  return new URL(input instanceof Request ? input.url : String(input));
}

const baseQuery: EmployeesQuery = { search: '', page: 1, take: 10 };

describe('employeesApi', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(employeesApi.util.resetApiState());
  });

  it('maps page, take, search and sort to the users query', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ items: [], total: 0, limit: 25, offset: 50 }),
    );

    await fetchEmployees({
      search: 'ada',
      page: 3,
      take: 25,
      orderBy: 'email',
      order: 'desc',
    });

    const url = requestedUrl();
    expect(url.pathname).toBe('/api/users');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      search: 'ada',
      limit: '25',
      offset: '50',
      orderBy: 'email',
      order: 'desc',
    });
  });

  it('passes the role filter to the users query', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ items: [], total: 0, limit: 10, offset: 0 }),
    );

    await fetchEmployees({ ...baseQuery, role: Role.Doctor });

    expect(requestedUrl().searchParams.get('role')).toBe('doctor');
  });

  it('leaves out an empty search, an unset sort and an unset role', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ items: [], total: 0, limit: 10, offset: 0 }),
    );

    await fetchEmployees(baseQuery);

    expect(Object.fromEntries(requestedUrl().searchParams)).toEqual({
      limit: '10',
      offset: '0',
    });
  });

  it('returns employees named after the user, falling back to the email', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        items: [
          {
            id: 'u1',
            email: 'ada@example.com',
            firstName: 'Ada',
            lastName: 'Lovelace',
            role: 'doctor',
            createdAt: '2026-01-02T03:04:05.000Z',
          },
          {
            id: 'u2',
            email: 'anon@example.com',
            firstName: '',
            lastName: '',
            role: 'nurse',
            createdAt: '2026-02-03T04:05:06.000Z',
          },
        ],
        total: 42,
        limit: 10,
        offset: 0,
      }),
    );

    const result = await fetchEmployees(baseQuery);

    expect(result.data).toEqual({
      total: 42,
      items: [
        {
          id: 'u1',
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          role: 'doctor',
          createdAt: '2026-01-02T03:04:05.000Z',
        },
        {
          id: 'u2',
          name: 'anon@example.com',
          email: 'anon@example.com',
          role: 'nurse',
          createdAt: '2026-02-03T04:05:06.000Z',
        },
      ],
    });
  });

  it('returns the response status when the request is rejected', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, 400));

    const result = await fetchEmployees(baseQuery);

    expect(result.error).toEqual({ code: 400, data: null });
  });

  it('returns a zero code when the network is unreachable', async () => {
    const cause = { message: 'offline' };
    fetchMock.mockRejectedValue(cause);

    const result = await fetchEmployees(baseQuery);

    expect(result.error).toEqual({ code: 0, data: cause });
  });

  describe('createEmployee', () => {
    const body = {
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      role: Role.Doctor,
    };

    async function createEmployee() {
      const request = store.dispatch(
        employeesApi.endpoints.createEmployee.initiate(body),
      );
      const result = await request;
      request.reset();
      return result;
    }

    it('posts the employee and returns it as an employee', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(
          { id: 'u9', ...body, createdAt: '2026-11-18T10:00:00.000Z' },
          201,
        ),
      );

      const result = await createEmployee();

      const [input] = fetchMock.mock.calls[0];
      expect(input instanceof Request && input.method).toBe('POST');
      expect(requestedUrl().pathname).toBe('/api/users');
      await expect((input as Request).json()).resolves.toEqual(body);
      expect(result.data).toEqual({
        id: 'u9',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'doctor',
        createdAt: '2026-11-18T10:00:00.000Z',
      });
    });

    it('refetches a loaded list after a create', async () => {
      fetchMock.mockImplementation(async (input) =>
        input instanceof Request && input.method === 'POST'
          ? jsonResponse(
              { id: 'u9', ...body, createdAt: '2026-11-18T10:00:00.000Z' },
              201,
            )
          : jsonResponse({ items: [], total: 0, limit: 10, offset: 0 }),
      );
      const listRequests = () =>
        fetchMock.mock.calls.filter(
          ([input]) => input instanceof Request && input.method === 'GET',
        );
      // A subscribed list, as on the employees page.
      const list = store.dispatch(
        employeesApi.endpoints.employees.initiate(baseQuery),
      );
      await list;

      await createEmployee();

      await waitFor(() => expect(listRequests()).toHaveLength(2));
      list.unsubscribe();
    });
  });

  describe('employee', () => {
    const user = {
      id: 'u1',
      email: 'ada@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      role: 'doctor',
      createdAt: '2026-01-02T03:04:05.000Z',
    };

    async function fetchEmployee(id: string) {
      const request = store.dispatch(
        employeesApi.endpoints.employee.initiate(id),
      );
      const result = await request;
      request.unsubscribe();
      return result;
    }

    it('loads one employee with its names kept apart', async () => {
      fetchMock.mockResolvedValue(jsonResponse(user));

      const result = await fetchEmployee('u1');

      expect(requestedUrl().pathname).toBe('/api/users/u1');
      expect(result.data).toEqual({
        id: 'u1',
        name: 'Ada Lovelace',
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@example.com',
        role: 'doctor',
        createdAt: '2026-01-02T03:04:05.000Z',
      });
    });

    it('patches the employee and refetches it and the list', async () => {
      const changed = { ...user, lastName: 'King' };
      fetchMock.mockImplementation(async (input) => {
        const request = input as Request;
        if (request.method === 'PATCH') return jsonResponse(changed);
        if (new URL(request.url).pathname === '/api/users/u1') {
          return jsonResponse(user);
        }
        return jsonResponse({ items: [], total: 0, limit: 10, offset: 0 });
      });
      const getsOf = (pathname: string) =>
        fetchMock.mock.calls.filter(
          ([input]) =>
            (input as Request).method === 'GET' &&
            new URL((input as Request).url).pathname === pathname,
        );
      // Subscribed, as on the employee page and the list.
      const employee = store.dispatch(
        employeesApi.endpoints.employee.initiate('u1'),
      );
      const list = store.dispatch(
        employeesApi.endpoints.employees.initiate(baseQuery),
      );
      await Promise.all([employee, list]);

      const update = store.dispatch(
        employeesApi.endpoints.updateEmployee.initiate({
          id: 'u1',
          body: { lastName: 'King' },
        }),
      );
      const result = await update;
      update.reset();

      const patch = fetchMock.mock.calls
        .map(([input]) => input as Request)
        .find((request) => request.method === 'PATCH');
      if (!patch) throw new Error('No PATCH request was sent.');
      expect(new URL(patch.url).pathname).toBe('/api/users/u1');
      await expect(patch.json()).resolves.toEqual({ lastName: 'King' });
      expect(result.data?.name).toBe('Ada King');
      await waitFor(() => {
        expect(getsOf('/api/users/u1')).toHaveLength(2);
        expect(getsOf('/api/users')).toHaveLength(2);
      });
      employee.unsubscribe();
      list.unsubscribe();
    });

    describe('current user', () => {
      const getsOf = (pathname: string) =>
        fetchMock.mock.calls.filter(
          ([input]) =>
            (input as Request).method === 'GET' &&
            new URL((input as Request).url).pathname === pathname,
        );

      // Signed in as u1, with /me and the list subscribed as in the app.
      async function updateAsU1(id: string) {
        fetchMock.mockImplementation(async (input) => {
          const request = input as Request;
          if (request.method === 'PATCH') return jsonResponse({ ...user, id });
          if (new URL(request.url).pathname === '/api/auth/me') {
            return jsonResponse(user);
          }
          return jsonResponse({ items: [], total: 0, limit: 10, offset: 0 });
        });
        const me = store.dispatch(sessionApi.endpoints.currentUser.initiate());
        const list = store.dispatch(
          employeesApi.endpoints.employees.initiate(baseQuery),
        );
        await Promise.all([me, list]);

        const update = store.dispatch(
          employeesApi.endpoints.updateEmployee.initiate({
            id,
            body: { lastName: 'King' },
          }),
        );
        await update;
        update.reset();

        // The list refetch is invalidated together with /me.
        await waitFor(() => expect(getsOf('/api/users')).toHaveLength(2));
        return () => {
          me.unsubscribe();
          list.unsubscribe();
        };
      }

      it('refetches /me after the user saves themselves', async () => {
        const unsubscribe = await updateAsU1('u1');

        await waitFor(() => expect(getsOf('/api/auth/me')).toHaveLength(2));
        unsubscribe();
      });

      it('does not refetch /me after saving another employee', async () => {
        const unsubscribe = await updateAsU1('u2');

        expect(getsOf('/api/auth/me')).toHaveLength(1);
        unsubscribe();
      });
    });
  });

  describe('deleteEmployee', () => {
    async function deleteEmployee(id: string) {
      const request = store.dispatch(
        employeesApi.endpoints.deleteEmployee.initiate(id),
      );
      const result = await request;
      request.reset();
      return result;
    }

    it('deletes the user by id and succeeds on an empty 204', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

      const result = await deleteEmployee('u1');

      const [input] = fetchMock.mock.calls[0];
      expect(input instanceof Request && input.method).toBe('DELETE');
      expect(requestedUrl().pathname).toBe('/api/users/u1');
      expect(result.error).toBeUndefined();
    });

    it.each([404, 409])(
      'returns the response status %i when the delete is refused',
      async (status) => {
        fetchMock.mockResolvedValue(
          jsonResponse({ statusCode: status }, status),
        );

        const result = await deleteEmployee('u1');

        expect(result.error).toMatchObject({ code: status });
      },
    );

    it('refetches a loaded list after a delete', async () => {
      fetchMock.mockImplementation(async (input) =>
        (input as Request).method === 'DELETE'
          ? new Response(null, { status: 204 })
          : jsonResponse({ items: [], total: 0, limit: 10, offset: 0 }),
      );
      const listRequests = () =>
        fetchMock.mock.calls.filter(
          ([input]) => (input as Request).method === 'GET',
        );
      const list = store.dispatch(
        employeesApi.endpoints.employees.initiate(baseQuery),
      );
      await list;

      await deleteEmployee('u1');

      await waitFor(() => expect(listRequests()).toHaveLength(2));
      list.unsubscribe();
    });
  });
});
