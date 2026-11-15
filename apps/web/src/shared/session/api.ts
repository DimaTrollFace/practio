import { fetchApi, rtkApi } from '@/shared/api';
import type { CurrentUser } from './types';

export const sessionApi = rtkApi.injectEndpoints({
  endpoints: (build) => ({
    currentUser: build.query<CurrentUser, void>({
      async queryFn() {
        try {
          const { data, error, response } = await fetchApi.GET('/api/auth/me');

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: { code: 0, data: cause } };
        }
      },
    }),
  }),
});

export const { useCurrentUserQuery, useLazyCurrentUserQuery } = sessionApi;
