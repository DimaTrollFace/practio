import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';
import type { ClinicSettings } from '../types/clinic-settings';

export type UpdateClinicSettingsInput =
  components['schemas']['UpdateClinicSettingsRequestDto'];

export const clinicSettingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    clinicSettings: build.query<ClinicSettings, void>({
      async queryFn() {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/clinic-settings',
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.ClinicSettings],
    }),
    updateClinicSettings: build.mutation<
      ClinicSettings,
      UpdateClinicSettingsInput
    >({
      async queryFn(body) {
        try {
          const { data, error, response } = await fetchApi.PATCH(
            '/api/clinic-settings',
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
      invalidatesTags: [RTK_TAGS.ClinicSettings],
    }),
  }),
});

export const { useClinicSettingsQuery, useUpdateClinicSettingsMutation } =
  clinicSettingsApi;
