import { mixed, object, type InferType } from 'yup';
import {
  DASHBOARD_PERIODS,
  DashboardPeriod,
} from '../constants/dashboard-period';

// A short key keeps the URL compact: p = period.
export const dashboardParamsSchema = object({
  p: mixed<DashboardPeriod>()
    .oneOf(DASHBOARD_PERIODS)
    .defined()
    .default(DashboardPeriod.ThisMonth),
});

export type DashboardParams = InferType<typeof dashboardParamsSchema>;
