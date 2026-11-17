import { Role } from '@practio/permissions';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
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
});
