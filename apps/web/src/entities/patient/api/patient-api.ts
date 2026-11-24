import {
  baseApi,
  fetchApi,
  networkError,
  RTK_TAGS,
  type components,
} from '@/shared/api';
import type { PatientSource } from '../types/patient';
import { formatPatientName } from '../utils/format-patient-name';

type PatientSourceResponse = components['schemas']['PatientSourceResponseDto'];

function toPatientSource(patient: PatientSourceResponse): PatientSource {
  return { ...patient, name: formatPatientName(patient) };
}

// Patients as select options, for every feature that picks one. They read
// the list tag, so creating, changing or deleting a patient refreshes them.
export const patientApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    patientsSource: build.query<PatientSource[], string>({
      async queryFn(search) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/patients/source',
            { params: { query: { search: search || undefined } } },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: data.map(toPatientSource) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.PatientList],
    }),
    // Select options for the given ids; unknown ids are left out.
    patientsSourceByIds: build.query<PatientSource[], string[]>({
      async queryFn(ids) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/patients/source/by-ids',
            { params: { query: { ids } } },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data: data.map(toPatientSource) };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.PatientList],
    }),
  }),
});

export const { useLazyPatientsSourceQuery, useLazyPatientsSourceByIdsQuery } =
  patientApi;
