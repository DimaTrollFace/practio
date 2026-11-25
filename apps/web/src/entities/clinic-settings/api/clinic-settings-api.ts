import { baseApi, fetchApi, networkError, RTK_TAGS } from '@/shared/api';
import type { ClinicSettings } from '../types/clinic-settings';

// Reads the clinic settings. Changes live in features/clinic-settings and
// invalidate RTK_TAGS.ClinicSettings, so this query refetches.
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
  }),
});

export const { useClinicSettingsQuery } = clinicSettingsApi;
