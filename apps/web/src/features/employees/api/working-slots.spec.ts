import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/shared/store';
import { scheduleErrorCode, workingSlotsApi } from './working-slots';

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

const slot = {
  id: 's1',
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '13:00',
} as const;

function lastRequest(): Request {
  return fetchMock.mock.calls.at(-1)?.[0] as Request;
}

async function fetchSlots(userId: string) {
  const request = store.dispatch(
    workingSlotsApi.endpoints.workingSlots.initiate(userId),
  );
  const result = await request;
  request.unsubscribe();
  return result;
}

describe('workingSlotsApi', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(workingSlotsApi.util.resetApiState());
  });

  it("loads the employee's slots", async () => {
    fetchMock.mockResolvedValue(jsonResponse([slot]));

    const result = await fetchSlots('u1');

    expect(lastRequest().method).toBe('GET');
    expect(new URL(lastRequest().url).pathname).toBe(
      '/api/users/u1/working-slots',
    );
    expect(result.data).toEqual([slot]);
  });

  it('returns the status and body of a failed load', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ code: 'EMPLOYEE_NOT_FOUND' }, 404),
    );

    const result = await fetchSlots('u1');

    expect(result.error).toEqual({
      code: 404,
      data: { code: 'EMPLOYEE_NOT_FOUND' },
    });
  });

  it('creates a slot', async () => {
    fetchMock.mockResolvedValue(jsonResponse(slot, 201));

    const result = await store.dispatch(
      workingSlotsApi.endpoints.createWorkingSlot.initiate({
        employeeId: 'u1',
        body: { dayOfWeek: 1, startTime: '09:00', endTime: '13:00' },
      }),
    );

    expect(lastRequest().method).toBe('POST');
    expect(new URL(lastRequest().url).pathname).toBe(
      '/api/users/u1/working-slots',
    );
    await expect(lastRequest().json()).resolves.toEqual({
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '13:00',
    });
    expect(result.data).toEqual(slot);
  });

  it('updates a slot', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ...slot, endTime: '14:00' }));

    await store.dispatch(
      workingSlotsApi.endpoints.updateWorkingSlot.initiate({
        employeeId: 'u1',
        slotId: 's1',
        body: { endTime: '14:00' },
      }),
    );

    expect(lastRequest().method).toBe('PATCH');
    expect(new URL(lastRequest().url).pathname).toBe(
      '/api/users/u1/working-slots/s1',
    );
    await expect(lastRequest().json()).resolves.toEqual({ endTime: '14:00' });
  });

  it('deletes a slot', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    const result = await store.dispatch(
      workingSlotsApi.endpoints.deleteWorkingSlot.initiate({
        employeeId: 'u1',
        slotId: 's1',
      }),
    );

    expect(lastRequest().method).toBe('DELETE');
    expect(new URL(lastRequest().url).pathname).toBe(
      '/api/users/u1/working-slots/s1',
    );
    expect(result.error).toBeUndefined();
  });

  it('refetches the slots after a change', async () => {
    fetchMock.mockResolvedValue(jsonResponse([]));
    const subscription = store.dispatch(
      workingSlotsApi.endpoints.workingSlots.initiate('u1'),
    );
    await subscription;

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await store.dispatch(
      workingSlotsApi.endpoints.deleteWorkingSlot.initiate({
        employeeId: 'u1',
        slotId: 's1',
      }),
    );

    await vi.waitFor(() => {
      const loads = fetchMock.mock.calls.filter(
        ([input]) => (input as Request).method === 'GET',
      );
      expect(loads).toHaveLength(2);
    });
    subscription.unsubscribe();
  });
});

describe('scheduleErrorCode', () => {
  it('reads the code of a schedules error body', () => {
    expect(
      scheduleErrorCode({
        code: 409,
        data: { code: 'OVERLAPPING_WORKING_SLOT' },
      }),
    ).toBe('OVERLAPPING_WORKING_SLOT');
  });

  it('is null when the body has no code', () => {
    expect(scheduleErrorCode({ code: 500, data: null })).toBeNull();
    expect(
      scheduleErrorCode({ code: 0, data: { message: 'offline' } }),
    ).toBeNull();
  });
});
