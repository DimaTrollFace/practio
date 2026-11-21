import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken, rtkApi } from '@/shared/api';
import { store } from '@/shared/store';
import { renderWithProviders } from '@/test/render';
import { MetadataProvider } from './metadata-provider';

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
  updatedAt: '2026-01-02T03:04:05.000Z',
};

const description = () =>
  document.head
    .querySelector('meta[name="description"]')
    ?.getAttribute('content');

function renderProvider() {
  return renderWithProviders(
    <MetadataProvider>
      <div data-testid="content" />
    </MetadataProvider>,
  );
}

describe('MetadataProvider', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    clearAccessToken();
    store.dispatch(rtkApi.util.resetApiState());
  });

  it('shows the clinic title and description without a signed-in user', async () => {
    fetchMock.mockResolvedValue(jsonResponse(settings));

    renderProvider();

    await waitFor(() => expect(document.title).toBe('Practio Clinic'));
    expect(description()).toBe('Family clinic in Kyiv.');
  });

  it('leaves out the description when it is empty', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ...settings, description: '' }));

    renderProvider();

    await waitFor(() => expect(document.title).toBe('Practio Clinic'));
    expect(description()).toBeUndefined();
  });

  it('keeps the default title when the settings fail to load', async () => {
    fetchMock.mockResolvedValue(jsonResponse(null, 500));

    renderProvider();

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(document.title).toBe('Practio');
    expect(description()).toBeUndefined();
  });
});
