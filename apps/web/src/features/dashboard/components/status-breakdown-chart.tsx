import { PieChart } from '@mui/x-charts/PieChart';
import { useMemo } from 'react';
import { useFormatNumber, useTranslate } from '@/shared/i18n';
import { useSourceAppointmentStatuses } from '@/entities/appointment';
import type { ReportOverview } from '../types/report-overview';
import { DashboardCard } from './dashboard-card';

interface StatusBreakdownChartProps {
  /** Undefined while it loads. */
  overview: ReportOverview | undefined;
}

const CHART_HEIGHT = 280;

/** The period's appointments split by status, as a donut. */
export function StatusBreakdownChart({ overview }: StatusBreakdownChartProps) {
  const { t } = useTranslate();
  const formatNumber = useFormatNumber();
  const { map: statusMap } = useSourceAppointmentStatuses();
  const isLoading = overview === undefined;
  const totals = overview?.statusTotals;

  const data = useMemo(
    () =>
      (totals ?? [])
        // An empty slice adds a legend entry with nothing to point at.
        .filter(({ count }) => count > 0)
        .map(({ status, count }) => {
          const { title, mainColor } = statusMap[status];

          return { id: status, value: count, label: title, color: mainColor };
        }),
    [totals, statusMap],
  );

  const isEmpty = !isLoading && data.length === 0;

  return (
    <DashboardCard
      title={t('dashboard-chart-status')}
      isEmpty={isEmpty}
      data-testid="dashboard-chart-status"
    >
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
    </DashboardCard>
  );
}
