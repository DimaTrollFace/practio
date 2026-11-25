import { Typography } from '@mui/material';
import { APPOINTMENT_STATUSES } from '@practio/appointments';
import { dayjs } from '@practio/dates';
import { BarChart } from '@mui/x-charts/BarChart';
import sum from 'lodash/sum';
import { useMemo } from 'react';
import { useDateLocale, useFormatNumber, useTranslate } from '@/shared/i18n';
import { STATUS_CHART_COLORS } from '../constants/status-chart-colors';
import type { ReportOverview } from '../types/report-overview';
import {
  bucketStatusCounts,
  ChartBucket,
  chooseChartBucket,
} from '../utils/bucket-status-counts';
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
  const locale = useDateLocale();
  const formatNumber = useFormatNumber();
  const isLoading = overview === undefined;
  const days = overview?.appointmentsByDay;

  const chart = useMemo(() => {
    const daily = days ?? [];
    const bucket = chooseChartBucket(daily.length);
    const buckets = bucketStatusCounts({ days: daily, bucket });
    const isWeekly = bucket === ChartBucket.Week;
    const starts = buckets.map(({ start }) => start);
    const series = APPOINTMENT_STATUSES.map((status) => ({
      id: status,
      label: t(`appointment-status-${status}`),
      color: STATUS_CHART_COLORS[status],
      stack: 'total',
      data: buckets.map(({ counts }) => counts[status]),
      valueFormatter: (value: number | null) => formatNumber(value ?? 0),
    }));
    const total = sum(buckets.flatMap(({ counts }) => Object.values(counts)));

    return { isWeekly, starts, series, total };
  }, [days, t, formatNumber]);

  const isEmpty = !isLoading && chart.total === 0;
  const title = chart.isWeekly
    ? t('dashboard-chart-appointments-weekly')
    : t('dashboard-chart-appointments-daily');

  // Ticks show the day; the tooltip names a week by its first day.
  const formatTick = (start: string) =>
    dayjs.utc(start).locale(locale).format('D MMM');
  const formatTooltip = (start: string) => {
    const day = formatTick(start);
    if (!chart.isWeekly) return day;

    return t('dashboard-chart-week-of', { day });
  };

  return (
    <DashboardCard
      title={title}
      isFullWidth
      data-testid="dashboard-chart-appointments"
    >
      {isEmpty ? (
        <Typography
          className={styles.empty}
          color="text.secondary"
          data-testid="dashboard-chart-appointments-empty"
        >
          {t('dashboard-chart-empty')}
        </Typography>
      ) : (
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
      )}
    </DashboardCard>
  );
}
