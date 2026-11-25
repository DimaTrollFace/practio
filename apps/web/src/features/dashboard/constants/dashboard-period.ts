/** The periods the dashboard offers; each runs up to today. */
export enum DashboardPeriod {
  ThisWeek = 'this-week',
  ThisMonth = 'this-month',
  Last30Days = 'last-30-days',
  Last90Days = 'last-90-days',
  ThisYear = 'this-year',
}

export const DASHBOARD_PERIODS: readonly DashboardPeriod[] =
  Object.values(DashboardPeriod);
