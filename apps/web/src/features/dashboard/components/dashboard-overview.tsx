import { useTranslate } from '@/shared/i18n';
import { ListResultError } from '@/shared/components/list-result';
import { RefreshButton } from '@/shared/components/refresh-button';
import { useReportOverviewQuery } from '../api/reports-api';
import { useDashboardPeriod } from '../hooks/use-dashboard-period';
import styles from './dashboard-overview.module.scss';
import { AppointmentsOverTimeChart } from './appointments-over-time-chart';
import { BusiestTimesHeatmap } from './busiest-times-heatmap';
import { DashboardPeriodPicker } from './dashboard-period-picker';
import { EmployeeLoadChart } from './employee-load-chart';
import { KpiSummary } from './kpi-summary';
import { NewPatientsChart } from './new-patients-chart';
import { StatusBreakdownChart } from './status-breakdown-chart';

/**
 * The dashboard's report for the picked period: the KPIs, then the charts.
 * Renders grid items: place it in DashboardGrid.
 */
export function DashboardOverview() {
  const { t } = useTranslate();
  const { period, range, setPeriod } = useDashboardPeriod();
  const { data, isFetching, isError, refetch } = useReportOverviewQuery(
    range,
    // Totals change with every visit booked: refetch on each open.
    { refetchOnMountOrArgChange: true },
  );
  const isErrorShown = isError && !isFetching;
  // The previous period's numbers stay hidden while another period loads.
  const overview = isFetching ? undefined : data;

  return (
    <>
      <div className={styles.toolbar} data-span="full">
        <DashboardPeriodPicker value={period} onChange={setPeriod} />
        <RefreshButton
          onRefresh={refetch}
          isLoading={isFetching}
          data-testid="dashboard-refresh"
        />
      </div>
      {isErrorShown ? (
        <ListResultError
          data-span="full"
          title={t('dashboard-error-title')}
          description={t('dashboard-error-subtitle')}
          onRetry={refetch}
          data-testid="dashboard-error"
        />
      ) : (
        <>
          <KpiSummary
            overview={overview}
            data-span="full"
            data-testid="dashboard-kpis"
          />
          <AppointmentsOverTimeChart overview={overview} />
          <StatusBreakdownChart overview={overview} />
          <EmployeeLoadChart overview={overview} />
          <NewPatientsChart overview={overview} />
          <BusiestTimesHeatmap overview={overview} />
        </>
      )}
    </>
  );
}
