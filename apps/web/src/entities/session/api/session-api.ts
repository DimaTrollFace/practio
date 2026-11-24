import { baseApi, fetchApi, networkError, RTK_TAGS } from '@/shared/api';
import type { CurrentUser } from '../types/current-user';

export const sessionApi = baseApi.injectEndpoints({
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
          return { error: networkError(cause) };
        }
      },
      providesTags: (result) =>
        result ? [{ type: RTK_TAGS.CurrentUser, id: result.id }] : [],
    }),
  }),
});

export const { useCurrentUserQuery, useLazyCurrentUserQuery } = sessionApi;
