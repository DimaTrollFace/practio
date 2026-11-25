import { Typography } from '@mui/material';
import { PieChart } from '@mui/x-charts/PieChart';
import { useMemo } from 'react';
import { useFormatNumber, useTranslate } from '@/shared/i18n';
import { STATUS_CHART_COLORS } from '../constants/status-chart-colors';
import type { ReportOverview } from '../types/report-overview';
import { DashboardCard } from './dashboard-card';
import styles from './dashboard-chart.module.scss';

interface StatusBreakdownChartProps {
  /** Undefined while it loads. */
  overview: ReportOverview | undefined;
}

const CHART_HEIGHT = 280;

/** The period's appointments split by status, as a donut. */
export function StatusBreakdownChart({ overview }: StatusBreakdownChartProps) {
  const { t } = useTranslate();
  const formatNumber = useFormatNumber();
  const isLoading = overview === undefined;
  const totals = overview?.statusTotals;

  const data = useMemo(
    () =>
      (totals ?? [])
        // An empty slice adds a legend entry with nothing to point at.
        .filter(({ count }) => count > 0)
        .map(({ status, count }) => ({
          id: status,
          value: count,
          label: t(`appointment-status-${status}`),
          color: STATUS_CHART_COLORS[status],
        })),
    [totals, t],
  );

  const isEmpty = !isLoading && data.length === 0;

  return (
    <DashboardCard
      title={t('dashboard-chart-status')}
      data-testid="dashboard-chart-status"
    >
      {isEmpty ? (
        <Typography
          className={styles.empty}
          color="text.secondary"
          data-testid="dashboard-chart-status-empty"
        >
          {t('dashboard-chart-empty')}
        </Typography>
      ) : (
        <PieChart
          height={CHART_HEIGHT}
          loading={isLoading}
          series={[
            {
              data,
              innerRadius: '60%',
              outerRadius: '95%',
              paddingAngle: 1,
              cornerRadius: 4,
              highlightScope: { fade: 'global', highlight: 'item' },
              valueFormatter: ({ value }) => formatNumber(value),
            },
          ]}
          slotProps={{
            legend: { direction: 'vertical' },
          }}
        />
      )}
    </DashboardCard>
  );
}
