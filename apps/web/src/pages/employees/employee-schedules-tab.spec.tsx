import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi, clearAccessToken } from '@/shared/api';
import { sessionApi, type CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { setScreen } from '@/test/media';
import { renderWithProviders } from '@/test/render';
import { loadCurrentUser } from '@/test/session';
import { setupUser } from '@/test/user';
import type { WorkingSlotDto } from '@/features/employees';
import { EmployeeSchedulesTab } from './employee-schedules-tab';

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

const admin: CurrentUser = {
  id: 'me',
  email: 'admin@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'admin',
};

const receptionist: CurrentUser = { ...admin, role: 'receptionist' };

const monday: WorkingSlotDto = {
  id: 's1',
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '13:00',
};

interface Answers {
  currentUser?: CurrentUser;
  /** Status of GET /api/users/u1/working-slots. */
  loadStatus?: number;
  /** Status and body of POST and PATCH. */
  saveStatus?: number;
  saveBody?: unknown;
  /** Status of DELETE. */
  deleteStatus?: number;
  /** PATCH finds the slot deleted by someone else: 404, and it's gone. */
  isGoneOnEdit?: boolean;
}

// A small in-memory API, so refetches after a change show the change.
function respond({
  currentUser = admin,
  loadStatus = 200,
  saveStatus,
  saveBody = null,
  deleteStatus = 204,
  isGoneOnEdit = false,
}: Answers = {}) {
  let slots: WorkingSlotDto[] = [monday];
  let nextId = 2;

  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    const { pathname } = new URL(request.url);
    const slotId = pathname.split('/working-slots/')[1];

    if (pathname === '/api/auth/me') return jsonResponse(currentUser);
    if (pathname === '/api/users/u1/working-slot-overrides') {
      return jsonResponse([]);
    }

    switch (request.method) {
      case 'GET':
        return loadStatus === 200
          ? jsonResponse(slots)
          : jsonResponse(null, loadStatus);
      case 'POST': {
        if (saveStatus) return jsonResponse(saveBody, saveStatus);
        const created = {
          id: `s${nextId++}`,
          ...(await request.clone().json()),
        };
        slots = [...slots, created];
        return jsonResponse(created, 201);
      }
      case 'PATCH': {
        if (isGoneOnEdit) {
          slots = slots.filter((slot) => slot.id !== slotId);
          return jsonResponse(
            { statusCode: 404, code: 'WORKING_SLOT_NOT_FOUND' },
            404,
          );
        }
        if (saveStatus) return jsonResponse(saveBody, saveStatus);
        const changes = await request.clone().json();
        slots = slots.map((slot) =>
          slot.id === slotId ? { ...slot, ...changes } : slot,
        );
        return jsonResponse(slots.find((slot) => slot.id === slotId));
      }
      case 'DELETE':
        if (deleteStatus !== 204) return jsonResponse(null, deleteStatus);
        slots = slots.filter((slot) => slot.id !== slotId);
        return new Response(null, { status: 204 });
      default:
        return jsonResponse(null, 405);
    }
  });
}

const requests = (method: string) =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === method);

// `from..to` of every overrides request, in order.
const overrideRanges = () =>
  requests('GET')
    .map((request) => new URL(request.url))
    .filter((url) => url.pathname === '/api/users/u1/working-slot-overrides')
    .map(
      (url) => `${url.searchParams.get('from')}..${url.searchParams.get('to')}`,
    );

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

function renderTab() {
  const router = createMemoryRouter(
    [
      { path: '/employees', element: <div data-testid="employees-list" /> },
      {
        path: '/employees/:id',
        children: [{ path: 'schedules', element: <EmployeeSchedulesTab /> }],
      },
    ],
    { initialEntries: ['/employees/u1/schedules'] },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

// The overrides board below has the same columns; these tests are about the
// weekly one.
const day = (dayOfWeek: number) =>
  within(screen.getByTestId('employee-schedule-weekly')).getByTestId(
    `base-working-slots-day-${dayOfWeek}`,
  );

const slotTimes = (dayOfWeek: number) =>
  within(day(dayOfWeek))
    .queryAllByTestId('base-working-slot-content')
    .map((element) => element.textContent);

const input = (testId: string) =>
  screen.getByTestId(testId).querySelector('input') as HTMLInputElement;

// MUI's time field shows its sections in a `role="group"` element, which
// carries aria-invalid; the hidden input underneath only holds the value.
const timeField = (testId: string) =>
  screen.getByTestId(testId).querySelector('[role="group"]') as HTMLElement;

function fillTimes(startTime: string, endTime: string) {
  fireEvent.change(input('working-slot-start-time'), {
    target: { value: startTime },
  });
  fireEvent.change(input('working-slot-end-time'), {
    target: { value: endTime },
  });
}

const board = () => screen.findByTestId('employee-schedules');

describe('EmployeeSchedulesTab', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    setScreen('desktop');
    store.dispatch(baseApi.util.resetApiState());
    store.dispatch(sessionApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it('shows a spinner, then the slots in their day columns', async () => {
    respond();
    await loadCurrentUser();
    renderTab();

    expect(screen.getByTestId('employee-schedules-loading')).toBeTruthy();
    await board();

    expect(slotTimes(1)).toEqual(['09:00 - 13:00']);
    expect(slotTimes(2)).toEqual([]);
  });

  it('loads the overrides of the week the picker moves to', async () => {
    // Only Date: user-event and MUI transitions keep their real timers.
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-11-18T12:00:00Z'));
    try {
      const user = setupUser();
      respond();
      await loadCurrentUser();
      renderTab();
      await board();

      await user.click(screen.getByTestId('week-picker-next'));

      await waitFor(() =>
        expect(overrideRanges()).toContain('2026-11-23..2026-11-29'),
      );
      expect(overrideRanges()).toContain('2026-11-16..2026-11-22');
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers a retry when the slots fail to load', async () => {
    respond({ loadStatus: 500 });
    await loadCurrentUser();
    renderTab();

    expect(await screen.findByTestId('employee-load-failed')).toBeTruthy();
  });

  it('says so when the employee does not exist', async () => {
    respond({ loadStatus: 404 });
    await loadCurrentUser();
    renderTab();

    expect(await screen.findByTestId('employee-not-found')).toBeTruthy();
  });

  it('creates a slot on the chosen day', async () => {
    const user = setupUser();
    respond();
    await loadCurrentUser();
    renderTab();
    await board();

    await user.click(within(day(3)).getByTestId('base-working-slot-add'));
    fillTimes('10:00', '12:30');
    await user.click(screen.getByTestId('base-working-slot-form-submit'));

    await waitFor(() => expect(requests('POST')).toHaveLength(1));
    await expect(requests('POST')[0].json()).resolves.toEqual({
      dayOfWeek: 3,
      startTime: '10:00',
      endTime: '12:30',
    });
    await waitFor(() => expect(slotTimes(3)).toEqual(['10:00 - 12:30']));
    expect(screen.queryByTestId('base-working-slot-form')).toBeNull();
  });

  it('does not send a slot that ends before it starts', async () => {
    const user = setupUser();
    respond();
    await loadCurrentUser();
    renderTab();
    await board();

    await user.click(within(day(3)).getByTestId('base-working-slot-add'));
    fillTimes('12:00', '10:00');
    await user.click(screen.getByTestId('base-working-slot-form-submit'));

    await waitFor(() =>
      expect(
        timeField('working-slot-end-time').getAttribute('aria-invalid'),
      ).toBe('true'),
    );
    expect(requests('POST')).toHaveLength(0);
  });

  it('shows the overlap error in the form and keeps it open', async () => {
    const user = setupUser();
    respond({
      saveStatus: 409,
      saveBody: { statusCode: 409, code: 'OVERLAPPING_WORKING_SLOT' },
    });
    await loadCurrentUser();
    renderTab();
    await board();

    await user.click(within(day(1)).getByTestId('base-working-slot-add'));
    fillTimes('12:00', '14:00');
    await user.click(screen.getByTestId('base-working-slot-form-submit'));

    await waitFor(() =>
      expect(
        screen.getByTestId('base-working-slot-general-error').textContent,
      ).toContain('employee-schedule-slot-overlap'),
    );
    expect(screen.getByTestId('base-working-slot-form')).toBeTruthy();
  });

  it('edits the times of a slot', async () => {
    const user = setupUser();
    respond();
    await loadCurrentUser();
    renderTab();
    await board();

    await user.dblClick(
      within(day(1)).getByTestId('base-working-slot-content'),
    );
    expect(input('working-slot-start-time').value).toBe('09:00');
    expect(input('working-slot-end-time').value).toBe('13:00');

    fillTimes('09:00', '14:00');
    await user.click(screen.getByTestId('base-working-slot-form-submit'));

    await waitFor(() => expect(requests('PATCH')).toHaveLength(1));
    expect(new URL(requests('PATCH')[0].url).pathname).toBe(
      '/api/users/u1/working-slots/s1',
    );
    await expect(requests('PATCH')[0].json()).resolves.toEqual({
      startTime: '09:00',
      endTime: '14:00',
    });
    await waitFor(() => expect(slotTimes(1)).toEqual(['09:00 - 14:00']));
  });

  it('reloads the week when the edited slot was deleted elsewhere', async () => {
    const user = setupUser();
    respond({ isGoneOnEdit: true });
    await loadCurrentUser();
    renderTab();
    await board();

    await user.dblClick(
      within(day(1)).getByTestId('base-working-slot-content'),
    );
    fillTimes('09:00', '14:00');
    await user.click(screen.getByTestId('base-working-slot-form-submit'));

    await waitFor(() => expect(slotTimes(1)).toEqual([]));
    expect(screen.queryByTestId('base-working-slot-form')).toBeNull();
  });

  it('deletes a slot after confirming', async () => {
    const user = setupUser();
    respond();
    await loadCurrentUser();
    renderTab();
    await board();

    await user.click(screen.getByTestId('base-working-slot-actions'));
    await user.click(await screen.findByTestId('base-working-slot-delete'));
    await user.click(await screen.findByTestId('confirm-dialog-agree'));

    await waitFor(() => expect(requests('DELETE')).toHaveLength(1));
    expect(new URL(requests('DELETE')[0].url).pathname).toBe(
      '/api/users/u1/working-slots/s1',
    );
    await waitFor(() => expect(slotTimes(1)).toEqual([]));
  });

  it('keeps the slot when the delete fails', async () => {
    const user = setupUser();
    respond({ deleteStatus: 500 });
    await loadCurrentUser();
    renderTab();
    await board();

    await user.click(screen.getByTestId('base-working-slot-actions'));
    await user.click(await screen.findByTestId('base-working-slot-delete'));
    await user.click(await screen.findByTestId('confirm-dialog-agree'));

    await waitFor(() => expect(requests('DELETE')).toHaveLength(1));
    await waitFor(() =>
      expect(screen.queryByTestId('confirm-dialog')).toBeNull(),
    );
    expect(slotTimes(1)).toEqual(['09:00 - 13:00']);
  });

  it('is read-only without employees:write', async () => {
    respond({ currentUser: receptionist });
    await loadCurrentUser();
    renderTab();
    await board();

    expect(screen.queryAllByTestId('base-working-slot-add')).toEqual([]);
    expect(
      screen.getByTestId<HTMLButtonElement>('base-working-slot-actions')
        .disabled,
    ).toBe(true);
  });
});
