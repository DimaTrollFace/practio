import { baseApi, fetchApi, networkError, RTK_TAGS } from '@/shared/api';
import type { Gender } from '../types/gender';

// Reads of genders, shared by every feature that shows or picks one.
// The genders feature invalidates RTK_TAGS.Genders when it changes them.
export const genderApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Sorted by title and never paged by the API.
    genders: build.query<Gender[], void>({
      async queryFn() {
        try {
          const { data, error, response } = await fetchApi.GET('/api/genders');

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.Genders],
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
      providesTags: (_result, _error, id) => [{ type: RTK_TAGS.Genders, id }],
    }),
  }),
});

export const { useGendersQuery, useGenderQuery } = genderApi;
