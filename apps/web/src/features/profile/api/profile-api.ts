import type { CurrentUser } from '@/entities/session';
import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';

export type UpdateProfileInput = components['schemas']['UpdateUserRequestDto'];
export type ChangePasswordInput =
  components['schemas']['ChangePasswordRequestDto'];

// Changes the signed-in user makes to their own account.
export const profileApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    updateProfile: build.mutation<CurrentUser, UpdateProfileInput>({
      async queryFn(body) {
        try {
          const { data, error, response } = await fetchApi.PATCH(
            '/api/users/me',
            { body },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          const profile: CurrentUser = {
            id: data.id,
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName,
            role: data.role,
          };

          return { data: profile };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      // The user is also an employee: their page and the list show the change.
      invalidatesTags: (result) => {
        if (!result) return [];

        return [
          { type: RTK_TAGS.CurrentUser, id: result.id },
          { type: RTK_TAGS.Employee, id: result.id },
          RTK_TAGS.EmployeeList,
        ];
      },
    }),
    changePassword: build.mutation<void, ChangePasswordInput>({
      async queryFn(body) {
        try {
          // 204: success carries no body, so only the status matters.
          const { error, response } = await fetchApi.POST(
            '/api/auth/change-password',
            { body },
          );

          if (!response.ok) {
            return { error: { code: response.status, data: error } };
          }

          return { data: undefined };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
    }),
  }),
});

export const { useUpdateProfileMutation, useChangePasswordMutation } =
  profileApi;
