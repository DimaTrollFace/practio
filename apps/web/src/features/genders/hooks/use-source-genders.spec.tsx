import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Provider } from 'react-redux';
import { clearAccessToken } from '@/shared/api';
import { store } from '@/shared/store';
import { gendersApi } from '../api/genders';
import type { Gender } from '../types/gender';
import { useSourceGenders } from './use-source-genders';

const { fetchMock } = vi.hoisted(() => {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock };
});

const female: Gender = { id: 'g1', title: 'Female' };
const male: Gender = { id: 'g2', title: 'Male' };

function Wrapper({ children }: { children: ReactNode }) {
  return <Provider store={store}>{children}</Provider>;
}

// Two callers in one render, to check they share the map.
const renderGenders = () =>
  renderHook(
    () => ({ first: useSourceGenders(), second: useSourceGenders() }),
    { wrapper: Wrapper },
  );

describe('useSourceGenders', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify([female, male]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    clearAccessToken();
    store.dispatch(gendersApi.util.resetApiState());
  });

  it('returns an empty list and map while loading', () => {
    const { result } = renderGenders();

    expect(result.current.first).toMatchObject({
      data: [],
      map: {},
      isLoading: true,
      isFetching: true,
    });
  });

  it('maps every gender by id once loaded', async () => {
    const { result } = renderGenders();

    await waitFor(() => expect(result.current.first.isLoading).toBe(false));

    expect(result.current.first.data).toEqual([female, male]);
    expect(result.current.first.map).toEqual({ g1: female, g2: male });
    expect(result.current.first.map['unknown']).toBeUndefined();
  });

  it('builds the map once per data and shares it between callers', async () => {
    const { result, rerender } = renderGenders();

    await waitFor(() => expect(result.current.first.isLoading).toBe(false));
    const { map } = result.current.first;

    expect(result.current.second.map).toBe(map);

    rerender();
    expect(result.current.first.map).toBe(map);
  });
});
