import { BarChart } from '@mui/x-charts/BarChart';
import sum from 'lodash/sum';
import { useMemo } from 'react';
import { useFormatNumber, useTranslate } from '@/shared/i18n';
import { useSourceAppointmentStatuses } from '@/entities/appointment';
import type { ReportOverview } from '../types/report-overview';
import { useBucketLabels } from '../hooks/use-bucket-labels';
import { bucketStatusCounts } from '../utils/bucket-status-counts';
import { ChartBucket, chooseChartBucket } from '../utils/chart-bucket';
import { DashboardCard } from './dashboard-card';
import styles from './dashboard-chart.module.scss';

interface AppointmentsOverTimeChartProps {
  /** Undefined while it loads. */
  overview: ReportOverview | undefined;
}

const CHART_HEIGHT = 320;

/** Appointments per day, or per week for long periods, stacked by status. */
export function AppointmentsOverTimeChart({
  overview,
}: AppointmentsOverTimeChartProps) {
  const { t } = useTranslate();
  const formatNumber = useFormatNumber();
  const { data: statusOptions } = useSourceAppointmentStatuses();
  const isLoading = overview === undefined;
  const days = overview?.appointmentsByDay;

  const chart = useMemo(() => {
    const daily = days ?? [];
    const bucket = chooseChartBucket(daily.length);
    const buckets = bucketStatusCounts({ days: daily, bucket });
    const starts = buckets.map(({ start }) => start);
    const series = statusOptions.map(({ id, title, mainColor }) => {
      const data = buckets.map(({ counts }) => counts[id]);

      return {
        id,
        label: title,
        color: mainColor,
        stack: 'total',
        data,
        valueFormatter: (value: number | null) => formatNumber(value ?? 0),
      };
    });
    const total = sum(buckets.flatMap(({ counts }) => Object.values(counts)));

    return { bucket, starts, series, total };
  }, [days, statusOptions, formatNumber]);

  const isEmpty = !isLoading && chart.total === 0;
  const isWeekly = chart.bucket === ChartBucket.Week;
  const title = isWeekly
    ? t('dashboard-chart-appointments-weekly')
    : t('dashboard-chart-appointments-daily');

  const { formatTick, formatTooltip } = useBucketLabels(chart.bucket);

  return (
    <DashboardCard
      title={title}
      isFullWidth
      isEmpty={isEmpty}
      data-testid="dashboard-chart-appointments"
    >
      <BarChart
        className={styles.bars}
        height={CHART_HEIGHT}
        loading={isLoading}
        xAxis={[
          {
            scaleType: 'band',
            data: chart.starts,
            valueFormatter: (start: string, context) => {
              const isTooltip = context.location === 'tooltip';

              return isTooltip ? formatTooltip(start) : formatTick(start);
            },
            tickLabelMinGap: 12,
          },
        ]}
        yAxis={[{ tickMinStep: 1, width: 40 }]}
        series={chart.series}
        borderRadius={4}
        grid={{ horizontal: true }}
        slotProps={{
          legend: { direction: 'horizontal' },
        }}
      />
    </DashboardCard>
  );
}
