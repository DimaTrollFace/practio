import { BarChart } from '@mui/x-charts/BarChart';
import sum from 'lodash/sum';
import { useMemo } from 'react';
import { useFormatNumber, useTranslate } from '@/shared/i18n';
import { CHART_SERIES_COLORS } from '../constants/chart-colors';
import { useBucketLabels } from '../hooks/use-bucket-labels';
import type { ReportOverview } from '../types/report-overview';
import {
  bucketDailyCounts,
  ChartBucket,
  chooseChartBucket,
} from '../utils/chart-bucket';
import { DashboardCard } from './dashboard-card';
import styles from './dashboard-chart.module.scss';

interface NewPatientsChartProps {
  /** Undefined while it loads. */
  overview: ReportOverview | undefined;
}

const [SERIES_COLOR] = CHART_SERIES_COLORS;
const CHART_HEIGHT = 280;

/** Patients added per day, or per week for long periods. */
export function NewPatientsChart({ overview }: NewPatientsChartProps) {
  const { t } = useTranslate();
  const formatNumber = useFormatNumber();
  const isLoading = overview === undefined;
  const days = overview?.newPatientsByDay;

  const chart = useMemo(() => {
    const daily = days ?? [];
    const bucket = chooseChartBucket(daily.length);
    const buckets = bucketDailyCounts({ days: daily, bucket });
    const starts = buckets.map(({ start }) => start);
    const counts = buckets.map(({ count }) => count);
    const total = sum(counts);

    return { bucket, starts, counts, total };
  }, [days]);

  const { formatTick, formatTooltip } = useBucketLabels(chart.bucket);
  const isEmpty = !isLoading && chart.total === 0;
  const isWeekly = chart.bucket === ChartBucket.Week;
  const title = isWeekly
    ? t('dashboard-chart-new-patients-weekly')
    : t('dashboard-chart-new-patients-daily');

  return (
    <DashboardCard
      title={title}
      isEmpty={isEmpty}
      emptyTitle={t('dashboard-chart-new-patients-empty')}
      data-testid="dashboard-chart-new-patients"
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
        series={[
          {
            id: 'new-patients',
            label: t('dashboard-kpi-newPatients'),
            color: SERIES_COLOR,
            data: chart.counts,
            valueFormatter: (value) => formatNumber(value ?? 0),
          },
        ]}
        borderRadius={4}
        grid={{ horizontal: true }}
        // One series: the title names it.
        hideLegend
      />
    </DashboardCard>
  );
}
