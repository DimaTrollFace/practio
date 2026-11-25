import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baseApi, clearAccessToken } from '@/shared/api';
import type { CurrentUser } from '@/entities/session';
import { store } from '@/app/store';
import { HeaderSlotOutlet } from '@/shared/components/header-slot';
import { renderWithProviders } from '@/test/render';
import { loadCurrentUser } from '@/test/session';
import { setupUser } from '@/test/user';
import { ClinicSettingsGeneralTab } from './clinic-settings-general-tab';
import { ClinicSettingsLayout } from './clinic-settings-layout';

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

const settings = {
  timeZone: 'Europe/Warsaw',
  title: 'Practio Clinic',
  description: 'Family clinic in Kyiv.',
  calendarStartTime: '08:00',
  calendarEndTime: '20:00',
  calendarStepMinutes: 30,
  updatedAt: '2026-01-02T03:04:05.000Z',
};

const admin: CurrentUser = {
  id: 'me',
  email: 'admin@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'admin',
};

interface Answers {
  currentUser?: CurrentUser;
  /** Status of GET /api/clinic-settings. */
  loadStatus?: number;
  /** Status of PATCH /api/clinic-settings. */
  saveStatus?: number;
}

function respond({
  currentUser = admin,
  loadStatus = 200,
  saveStatus = 200,
}: Answers = {}) {
  // The stored settings, so a refetch after a save returns the saved values.
  let stored = settings;

  fetchMock.mockImplementation(async (input) => {
    const request = input as Request;
    const { pathname } = new URL(request.url);

    if (pathname === '/api/auth/me') return jsonResponse(currentUser);
    if (request.method === 'PATCH') {
      if (saveStatus !== 200) return jsonResponse(null, saveStatus);
      stored = { ...stored, ...(await request.clone().json()) };
      return jsonResponse(stored);
    }
    return loadStatus === 200
      ? jsonResponse(stored)
      : jsonResponse(null, loadStatus);
  });
}

const patchRequests = () =>
  fetchMock.mock.calls
    .map(([input]) => input as Request)
    .filter((request) => request.method === 'PATCH');

const openRouters: ReturnType<typeof createMemoryRouter>[] = [];

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: '/settings/clinic',
        element: (
          <>
            <HeaderSlotOutlet />
            <ClinicSettingsLayout />
          </>
        ),
        children: [{ path: 'general', element: <ClinicSettingsGeneralTab /> }],
      },
    ],
    { initialEntries: ['/settings/clinic/general'] },
  );
  openRouters.push(router);
  renderWithProviders(<RouterProvider router={router} />);
  return router;
}

const textbox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('textbox') as HTMLInputElement;

// MUI's time field keeps its value in a hidden input under the sections.
const timeInput = (testId: string) =>
  screen.getByTestId(testId).querySelector('input') as HTMLInputElement;

// An Autocomplete: its input is a combobox, not a textbox.
const combobox = (testId: string) =>
  within(screen.getByTestId(testId)).getByRole('combobox') as HTMLInputElement;

const form = () => screen.findByTestId('clinic-settings-general-form');

const button = (testId: string) =>
  screen.getByTestId<HTMLButtonElement>(testId);

// Read-only until the current user's permissions load; in the app they are
// loaded before any private page renders.
const editableForm = () =>
  waitFor(() => expect(button('clinic-settings-submit').disabled).toBe(false));

describe('ClinicSettingsGeneralTab', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(baseApi.util.resetApiState());
  });

  afterEach(() => {
    openRouters.splice(0).forEach((router) => router.dispose());
  });

  it('shows the title, the General tab and the current settings, with no back button', async () => {
    respond();
    renderPage();

    await form();
    expect(screen.getByTestId('clinic-settings-title')).toBeTruthy();
    expect(
      screen
        .getByTestId('clinic-settings-tab-general')
        .getAttribute('aria-selected'),
    ).toBe('true');
    expect(screen.queryByTestId('employee-back')).toBeNull();
    expect(textbox('clinic-settings-title-input').value).toBe('Practio Clinic');
    expect(textbox('clinic-settings-description').value).toBe(
      'Family clinic in Kyiv.',
    );
    expect(combobox('clinic-settings-time-zone').value).toBe('Europe/Warsaw');
    expect(timeInput('clinic-settings-calendar-start-time').value).toBe(
      '08:00',
    );
    expect(timeInput('clinic-settings-calendar-end-time').value).toBe('20:00');
    // Tests run in cimode, so the option label is its translation key.
    expect(combobox('clinic-settings-calendar-step').value).toBe(
      'appointment-duration-minutes',
    );
  });

  it('saves the changes', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await editableForm();

    await user.clear(textbox('clinic-settings-title-input'));
    await user.type(textbox('clinic-settings-title-input'), ' Kyiv Clinic ');
    await user.click(button('clinic-settings-submit'));

    await waitFor(() => expect(patchRequests()).toHaveLength(1));
    await expect(patchRequests()[0].json()).resolves.toEqual({
      title: 'Kyiv Clinic',
      description: 'Family clinic in Kyiv.',
      timeZone: 'Europe/Warsaw',
      calendarStartTime: '08:00',
      calendarEndTime: '20:00',
      calendarStepMinutes: 30,
    });
    // Saved, so there is nothing left to cancel.
    await waitFor(() =>
      expect(button('clinic-settings-cancel').disabled).toBe(true),
    );
  });

  it('does not send an invalid form', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await editableForm();

    await user.clear(textbox('clinic-settings-title-input'));
    await user.click(button('clinic-settings-submit'));

    expect(await screen.findByText('rule-required')).toBeTruthy();
    expect(patchRequests()).toHaveLength(0);
  });

  it('saves the calendar settings', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await editableForm();

    fireEvent.change(timeInput('clinic-settings-calendar-start-time'), {
      target: { value: '07:30' },
    });
    fireEvent.change(timeInput('clinic-settings-calendar-end-time'), {
      target: { value: '21:00' },
    });
    await user.click(combobox('clinic-settings-calendar-step'));
    // In display order: 5, 10, 15, 20, 30, 60.
    const fifteenMinutes = screen.getAllByRole('option')[2];
    await user.click(fifteenMinutes);
    await user.click(button('clinic-settings-submit'));

    await waitFor(() => expect(patchRequests()).toHaveLength(1));
    await expect(patchRequests()[0].json()).resolves.toMatchObject({
      calendarStartTime: '07:30',
      calendarEndTime: '21:00',
      calendarStepMinutes: 15,
    });
  });

  it('does not send a calendar end before its start', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await editableForm();

    fireEvent.change(timeInput('clinic-settings-calendar-end-time'), {
      target: { value: '07:00' },
    });
    await user.click(button('clinic-settings-submit'));

    expect(await screen.findByText('calendar-end-after-start')).toBeTruthy();
    expect(patchRequests()).toHaveLength(0);
  });

  it('keeps the edits when the save fails', async () => {
    const user = setupUser();
    respond({ saveStatus: 500 });
    renderPage();
    await editableForm();

    await user.type(textbox('clinic-settings-title-input'), ' 2');
    await user.click(button('clinic-settings-submit'));

    await waitFor(() => expect(patchRequests()).toHaveLength(1));
    expect(textbox('clinic-settings-title-input').value).toBe(
      'Practio Clinic 2',
    );
    expect(button('clinic-settings-cancel').disabled).toBe(false);
  });

  it('drops the edits on Cancel', async () => {
    const user = setupUser();
    respond();
    renderPage();
    await editableForm();
    expect(button('clinic-settings-cancel').disabled).toBe(true);

    await user.type(textbox('clinic-settings-title-input'), ' 2');
    await user.click(button('clinic-settings-cancel'));

    expect(textbox('clinic-settings-title-input').value).toBe('Practio Clinic');
    expect(button('clinic-settings-cancel').disabled).toBe(true);
  });

  it('is read-only for a role without settings:manage', async () => {
    respond({ currentUser: { ...admin, role: 'doctor' } });
    await loadCurrentUser();
    renderPage();

    await form();
    expect(button('clinic-settings-submit').disabled).toBe(true);
    expect(textbox('clinic-settings-title-input').readOnly).toBe(true);
    expect(combobox('clinic-settings-calendar-step').readOnly).toBe(true);
  });

  it('offers a retry when the settings did not load', async () => {
    const user = setupUser();
    respond({ loadStatus: 500 });
    renderPage();

    expect(
      await screen.findByTestId('clinic-settings-load-failed'),
    ).toBeTruthy();

    respond();
    await user.click(screen.getByTestId('clinic-settings-retry'));

    expect(await form()).toBeTruthy();
  });
});
