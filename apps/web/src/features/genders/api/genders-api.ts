import type { Gender } from '@/entities/gender';
import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';

export type CreateGenderInput = components['schemas']['CreateGenderRequestDto'];
export type UpdateGenderInput = components['schemas']['UpdateGenderRequestDto'];

// Changes to genders. Each one invalidates RTK_TAGS.Genders, so the reads
// in entities/gender refetch.
export const gendersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    createGender: build.mutation<Gender, CreateGenderInput>({
      async queryFn(body) {
        try {
          const { data, error, response } = await fetchApi.POST(
            '/api/genders',
            { body },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: [RTK_TAGS.Genders],
    }),
    updateGender: build.mutation<
      Gender,
      { id: string; body: UpdateGenderInput }
    >({
      async queryFn({ id, body }) {
        try {
          const { data, error, response } = await fetchApi.PATCH(
            '/api/genders/{id}',
            { params: { path: { id } }, body },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: [RTK_TAGS.Genders],
    }),
    deleteGender: build.mutation<void, string>({
      async queryFn(id) {
        try {
          // 204: success carries no body, so only the status matters.
          const { error, response } = await fetchApi.DELETE(
            '/api/genders/{id}',
            { params: { path: { id } } },
          );

          if (!response.ok) {
            return { error: { code: response.status, data: error } };
          }

          return { data: undefined };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      invalidatesTags: [RTK_TAGS.Genders],
    }),
  }),
});

export const {
  useCreateGenderMutation,
  useUpdateGenderMutation,
  useDeleteGenderMutation,
} = gendersApi;
