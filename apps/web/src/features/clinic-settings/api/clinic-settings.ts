import { fetchApi, networkError, rtkApi, type components } from '@/shared/api';
import type { ClinicSettings } from '../types/clinic-settings';

export type UpdateClinicSettingsInput =
  components['schemas']['UpdateClinicSettingsRequestDto'];

// The clinic has one settings row: saving it refreshes every reader.
const CLINIC_SETTINGS_TAG = 'ClinicSettings';

export const clinicSettingsApi = rtkApi
  .enhanceEndpoints({ addTagTypes: [CLINIC_SETTINGS_TAG] })
  .injectEndpoints({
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
        providesTags: [CLINIC_SETTINGS_TAG],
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
        invalidatesTags: [CLINIC_SETTINGS_TAG],
      }),
    }),
  });

export const { useClinicSettingsQuery, useUpdateClinicSettingsMutation } =
  clinicSettingsApi;
