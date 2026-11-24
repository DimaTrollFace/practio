import { screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAccessToken, rtkApi } from '@/shared/api';
import { store } from '@/shared/store';
import { renderWithProviders } from '@/test/render';
import { setupUser } from '@/test/user';
import { SelectPatient } from './select-patient';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function urlOf(input: Parameters<typeof fetch>[0]): URL {
  return new URL(input instanceof Request ? input.url : String(input));
}

const ada = {
  id: 'p1',
  firstName: 'Ada',
  lastName: 'Lovelace',
  middleName: null,
  dateOfBirth: '1990-05-17',
  phone: '+380 44 123 4567',
};

const grace = {
  id: 'p2',
  firstName: 'Grace',
  lastName: 'Hopper',
  middleName: 'Brewster',
  dateOfBirth: null,
  phone: null,
};

// The search finds both patients; by ids, the ones asked for.
function respond() {
  fetchMock.mockImplementation(async (input) => {
    const url = urlOf(input);
    if (url.pathname === '/api/patients/source/by-ids') {
      const ids = url.searchParams.getAll('ids');
      return jsonResponse([ada, grace].filter((p) => ids.includes(p.id)));
    }
    if (url.pathname === '/api/patients/source') {
      return jsonResponse([grace, ada]);
    }
    return new Response(null, { status: 404 });
  });
}

const requests = (pathname: string) =>
  fetchMock.mock.calls
    .map(([input]) => urlOf(input))
    .filter((url) => url.pathname === pathname);

const onChange = vi.fn();

function Harness({ initial = null }: { initial?: string | null }) {
  const [value, setValue] = useState<string | null>(initial);

  return (
    <SelectPatient
      value={value}
      onChange={(_event, next) => {
        onChange(next);
        setValue(next);
      }}
      data-testid="patient"
    />
  );
}

const input = () =>
  within(screen.getByTestId('patient')).getByRole(
    'combobox',
  ) as HTMLInputElement;

// Past the hook's pause before a search.
const SEARCH_WAIT = { timeout: 2000 };

describe('SelectPatient', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    onChange.mockReset();
    clearAccessToken();
    store.dispatch(rtkApi.util.resetApiState());
    respond();
  });

  it('searches with no text when it opens and lists the patients', async () => {
    const user = setupUser();
    renderWithProviders(<Harness />);

    await user.click(input());

    const option = await screen.findByText('Lovelace Ada', {}, SEARCH_WAIT);
    expect(option.closest('[data-option]')?.getAttribute('data-option')).toBe(
      'p1',
    );
    expect(
      requests('/api/patients/source').map((url) =>
        url.searchParams.get('search'),
      ),
    ).toEqual([null]);
  });

  it('searches for the typed text', async () => {
    const user = setupUser();
    renderWithProviders(<Harness />);

    await user.type(input(), 'hop');

    await waitFor(
      () =>
        expect(
          requests('/api/patients/source').map((url) =>
            url.searchParams.get('search'),
          ),
        ).toContain('hop'),
      SEARCH_WAIT,
    );
  });

  it('loads a preset value by id and shows its name', async () => {
    renderWithProviders(<Harness initial="p2" />);

    await waitFor(() => expect(input().value).toBe('Hopper Grace Brewster'));
    expect(
      requests('/api/patients/source/by-ids').map((url) =>
        url.searchParams.getAll('ids'),
      ),
    ).toEqual([['p2']]);
  });

  it('gives the picked patient id to onChange', async () => {
    const user = setupUser();
    renderWithProviders(<Harness />);

    await user.click(input());
    const option = await screen.findByText('Lovelace Ada', {}, SEARCH_WAIT);
    await user.click(option);

    expect(onChange).toHaveBeenLastCalledWith('p1');
    expect(input().value).toBe('Lovelace Ada');
    // The picked patient came from the search: no lookup by id.
    expect(requests('/api/patients/source/by-ids')).toEqual([]);
  });
});
