import { fetchApi } from '../../../shared/api/base/fetch-api';
import { rtkApi } from '../../../shared/api/base/rtk-api';
import type { LoginInput } from '../model/login-input';
import type { CurrentUser, AccessToken } from '../types/session';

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
    login: build.mutation<AccessToken, LoginInput>({
      async queryFn(input) {
        try {
          const { data, response } = await fetchApi.POST('/api/auth/login', {
            body: input,
          });

          if (!response.ok || !data) {
            return { error: { code: response.status, data: undefined } };
          }

          return { data: { accessToken: data.accessToken } };
        } catch (cause) {
          return { error: { code: 0, data: cause } };
        }
      },
    }),
  }),
});

export const { useCurrentUserQuery, useLoginMutation, useLazyCurrentUserQuery } = sessionApi;
