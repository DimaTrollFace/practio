import type { ClinicSettings } from '@/entities/clinic-settings';
import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';

export type UpdateClinicSettingsInput =
  components['schemas']['UpdateClinicSettingsRequestDto'];

// Changes to the clinic settings. Each one invalidates RTK_TAGS.ClinicSettings,
// so the read in entities/clinic-settings refetches.
export const clinicSettingsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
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

export const { useUpdateClinicSettingsMutation } = clinicSettingsApi;
