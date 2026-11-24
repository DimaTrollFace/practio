import { fetchApi, networkError, rtkApi, type components } from '@/shared/api';
import type { Gender } from '../types/gender';

export type CreateGenderInput = components['schemas']['CreateGenderRequestDto'];
export type UpdateGenderInput = components['schemas']['UpdateGenderRequestDto'];

// One short list: any change refetches it whole.
const GENDERS_TAG = 'Genders';

export const gendersApi = rtkApi
  .enhanceEndpoints({ addTagTypes: [GENDERS_TAG] })
  .injectEndpoints({
    endpoints: (build) => ({
      // Sorted by title and never paged by the API.
      genders: build.query<Gender[], void>({
        async queryFn() {
          try {
            const { data, error, response } =
              await fetchApi.GET('/api/genders');

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        providesTags: [GENDERS_TAG],
      }),
      gender: build.query<Gender, string>({
        async queryFn(id) {
          try {
            const { data, error, response } = await fetchApi.GET(
              '/api/genders/{id}',
              { params: { path: { id } } },
            );

            if (!response.ok || !data) {
              return { error: { code: response.status, data: error } };
            }

            return { data };
          } catch (cause) {
            return { error: networkError(cause) };
          }
        },
        providesTags: (_result, _error, id) => [{ type: GENDERS_TAG, id }],
      }),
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
        invalidatesTags: [GENDERS_TAG],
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
        invalidatesTags: [GENDERS_TAG],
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
        invalidatesTags: [GENDERS_TAG],
      }),
    }),
  });

export const {
  useGendersQuery,
  useGenderQuery,
  useCreateGenderMutation,
  useUpdateGenderMutation,
  useDeleteGenderMutation,
} = gendersApi;
