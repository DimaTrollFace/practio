import { AppointmentStatus } from '@practio/appointments';
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi, clearAccessToken } from '@/shared/api';
import type { CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { renderWithProviders } from '@/test/render';
import { loadCurrentUser } from '@/test/session';
import { setupUser } from '@/test/user';
import type { Appointment } from '../types/appointment';
import {
  AppointmentFormDialog,
  type AppointmentFormDialogProps,
} from './appointment-form-dialog';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const receptionist: CurrentUser = {
  id: 'me',
  email: 'desk@example.com',
  firstName: 'Mary',
  lastName: 'Jackson',
  role: 'receptionist',
};

const ada = {
  id: 'p1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  middleName: null,
  dateOfBirth: null,
  phone: null,
};

const doctor = {
  id: 'e1',
  email: 'house@example.com',
  firstName: 'Greg',
  lastName: 'House',
  role: 'doctor',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const appointment: Appointment = {
  id: 'a1',
  patientId: 'p1',
  patient: {
    id: 'p1',
    firstName: 'Ada',
    lastName: 'Lovelace',
    middleName: null,
  },
  employeeId: 'e1',
  date: '2026-11-23',
  startTime: '10:00',
  endTime: '10:30',
  status: AppointmentStatus.Scheduled,
  reason: 'Check-up',
  notes: null,
  cancellationReason: null,
};

interface Answers {
  /** Status of GET /api/appointments/:id. */
  loadStatus?: number;
  /** Status of POST and PATCH /api/appointments. */
  saveStatus?: number;
}

function respond({ loadStatus = 200, saveStatus = 200 }: Answers = {}) {
  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    const { pathname } = new URL(request.url);

    if (pathname === '/api/auth/me') return jsonResponse(receptionist);
    if (pathname === '/api/users') {
      return jsonResponse({ items: [doctor], total: 1, limit: 100, offset: 0 });
    }
    if (pathname.startsWith('/api/patients/source')) {
      return jsonResponse([ada]);
    }
    if (!pathname.startsWith('/api/appointments')) {
      return jsonResponse(null, 404);
    }

    switch (request.method) {
      case 'GET':
        return loadStatus === 200
          ? jsonResponse(appointment)
          : jsonResponse(null, loadStatus);
      case 'POST':
      case 'PATCH': {
        if (saveStatus !== 200) return jsonResponse(null, saveStatus);
        const body = await request.clone().json();
        return jsonResponse({ ...appointment, ...body });
      }
      case 'DELETE':
        return new Response(null, { status: 204 });
      default:
        return jsonResponse(null, 405);
    }
  });
}

const requests = (method: string) =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter(
      (request) =>
        request.method === method &&
        new URL(request.url).pathname.startsWith('/api/appointments'),
    );

const onClose = vi.fn();

function renderDialog(props: Partial<AppointmentFormDialogProps> = {}) {
  renderWithProviders(<AppointmentFormDialog onClose={onClose} {...props} />);
}

const field = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('textbox') as HTMLInputElement;
const submitButton = () =>
  screen.getByTestId<HTMLButtonElement>('appointment-form-submit');

describe('AppointmentFormDialog', () => {
  beforeEach(async () => {
    fetchMock.mockReset();
    onClose.mockReset();
    clearAccessToken();
    store.dispatch(baseApi.util.resetApiState());
    respond();
    await loadCurrentUser();
  });

  it('creates an appointment from the prefill', async () => {
    const user = setupUser();
    renderDialog({
      prefill: {
        patientId: 'p1',
        employeeId: 'e1',
        date: '2026-11-23',
        startTime: '10:00',
        endTime: '10:30',
      },
    });

    await user.type(field('appointment-reason'), 'Check-up');
    await user.click(submitButton());

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [post] = requests('POST');
    expect(await post.json()).toEqual({
      patientId: 'p1',
      employeeId: 'e1',
      date: '2026-11-23',
      startTime: '10:00',
      endTime: '10:30',
      status: AppointmentStatus.Scheduled,
      reason: 'Check-up',
      notes: null,
      cancellationReason: null,
    });
  });

  it('does not send an appointment that is missing its fields', async () => {
    const user = setupUser();
    renderDialog();

    await user.click(submitButton());

    expect(
      await within(screen.getByTestId('appointment-form-dialog')).findAllByText(
        'rule-required',
      ),
    ).not.toHaveLength(0);
    expect(requests('POST')).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('loads an appointment by id and saves the change', async () => {
    const user = setupUser();
    renderDialog({ appointmentId: 'a1' });

    await waitFor(() =>
      expect(field('appointment-reason').value).toBe('Check-up'),
    );
    // Untouched, there is nothing to save.
    expect(submitButton().disabled).toBe(true);

    await user.type(field('appointment-notes'), 'Fasting');
    await user.click(submitButton());

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [patch] = requests('PATCH');
    expect(new URL(patch.url).pathname).toBe('/api/appointments/a1');
    expect(await patch.json()).toMatchObject({ notes: 'Fasting' });
  });

  it('hides the cancellation reason unless cancelled', async () => {
    renderDialog({ appointmentId: 'a1' });

    await waitFor(() =>
      expect(field('appointment-reason').value).toBe('Check-up'),
    );
    expect(screen.queryByTestId('appointment-cancellation-reason')).toBeNull();
  });

  it('keeps the dialog open when the save fails', async () => {
    respond({ saveStatus: 500 });
    const user = setupUser();
    renderDialog({ appointmentId: 'a1' });

    await waitFor(() =>
      expect(field('appointment-reason').value).toBe('Check-up'),
    );
    await user.type(field('appointment-notes'), 'Fasting');
    await user.click(submitButton());

    await waitFor(() => expect(requests('PATCH')).toHaveLength(1));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('deletes the appointment after confirming', async () => {
    const user = setupUser();
    renderDialog({ appointmentId: 'a1' });

    await user.click(await screen.findByTestId('appointment-form-delete'));
    await user.click(await screen.findByTestId('confirm-dialog-agree'));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [remove] = requests('DELETE');
    expect(new URL(remove.url).pathname).toBe('/api/appointments/a1');
  });

  it('offers a retry when the appointment fails to load', async () => {
    respond({ loadStatus: 500 });
    renderDialog({ appointmentId: 'a1' });

    expect(await screen.findByTestId('list-result-retry')).toBeTruthy();
    expect(submitButton().disabled).toBe(true);
  });
});
