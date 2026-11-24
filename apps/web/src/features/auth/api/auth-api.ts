import { baseApi, fetchApi, networkError, type components } from '@/shared/api';
import type { ForgotPasswordInput } from '../utils/forgot-password-input';
import type { LoginInput } from '../utils/login-input';
import type { AccessToken } from '../types/access-token';

type ForgotPasswordResult = components['schemas']['ForgotPasswordResponseDto'];
type ResetPasswordRequest = components['schemas']['ResetPasswordRequestDto'];

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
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
          return { error: networkError(cause) };
        }
      },
    }),
    logout: build.mutation<null, void>({
      async queryFn() {
        try {
          const { response } = await fetchApi.POST('/api/auth/logout');

          if (!response.ok) {
            return { error: { code: response.status, data: undefined } };
          }

          return { data: null };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
    }),
    forgotPassword: build.mutation<ForgotPasswordResult, ForgotPasswordInput>({
      async queryFn(input) {
        try {
          const { data, response } = await fetchApi.POST(
            '/api/auth/forgot-password',
            { body: input },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: undefined } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
    }),
    resetPassword: build.mutation<null, ResetPasswordRequest>({
      async queryFn(input) {
        try {
          const { error, response } = await fetchApi.POST(
            '/api/auth/reset-password',
            { body: input },
          );

          if (!response.ok) {
            return { error: { code: response.status, data: error } };
          }

          return { data: null };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
