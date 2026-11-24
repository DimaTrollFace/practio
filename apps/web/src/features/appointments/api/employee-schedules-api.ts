import { baseApi, fetchApi, networkError, RTK_TAGS } from '@/shared/api';
import type { EmployeeSchedule } from '../types/employee-schedule';
import type { DateRangeArgs } from './appointments-api';

export const employeeSchedulesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Every employee's working intervals per day, weekly slots with the
    // overrides applied; an empty day is a day off.
    employeeSchedules: build.query<EmployeeSchedule[], DateRangeArgs>({
      async queryFn({ from, to }) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/employee-schedules',
            { params: { query: { from, to } } },
          );

          if (!response.ok || !data) {
            return { error: { code: response.status, data: error } };
          }

          return { data };
        } catch (cause) {
          return { error: networkError(cause) };
        }
      },
      providesTags: [RTK_TAGS.EmployeeSchedules],
    }),
  }),
});

export const { useEmployeeSchedulesQuery } = employeeSchedulesApi;
