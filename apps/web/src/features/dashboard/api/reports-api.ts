import { baseApi, fetchApi, networkError, RTK_TAGS } from '@/shared/api';
import type { ReportOverview } from '../types/report-overview';
import type { PeriodRange } from '../utils/resolve-period-range';

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    reportOverview: build.query<ReportOverview, PeriodRange>({
      async queryFn({ from, to }) {
        try {
          const { data, error, response } = await fetchApi.GET(
            '/api/reports/overview',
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
      providesTags: [RTK_TAGS.ReportsOverview],
    }),
  }),
});

export const { useReportOverviewQuery } = reportsApi;
