import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/app/store';
import { clinicSettingsApi } from './clinic-settings-api';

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

async function fetchSettings() {
  const request = store.dispatch(
    clinicSettingsApi.endpoints.clinicSettings.initiate(),
  );
  const result = await request;
  request.unsubscribe();
  return result;
}

const lastRequest = () => fetchMock.mock.calls.at(-1)?.[0] as Request;

describe('clinicSettingsApi', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(clinicSettingsApi.util.resetApiState());
  });

  it('loads the settings', async () => {
    fetchMock.mockResolvedValue(jsonResponse(settings));

    const result = await fetchSettings();

    expect(new URL(lastRequest().url).pathname).toBe('/api/clinic-settings');
    expect(result.data).toEqual(settings);
  });

  it('reports a failed load with its status', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, 500));

    const result = await fetchSettings();

    expect(result.error).toMatchObject({ code: 500 });
  });
});
