import { BarChart } from '@mui/x-charts/BarChart';
import { useMemo } from 'react';
import { formatFullName } from '@/entities/employee';
import { useFormatNumber, useTranslate } from '@/shared/i18n';
import { CHART_SERIES_COLORS } from '../constants/chart-colors';
import type { ReportOverview } from '../types/report-overview';
import { DashboardCard } from './dashboard-card';
import styles from './dashboard-chart.module.scss';

interface EmployeeLoadChartProps {
  /** Undefined while it loads. */
  overview: ReportOverview | undefined;
}

const [BOOKED_COLOR, WORKING_COLOR] = CHART_SERIES_COLORS;
const ROW_HEIGHT = 56;
// The legend and the value axis below the bars.
const CHART_CHROME_HEIGHT = 96;
const MIN_CHART_HEIGHT = 240;
const MINUTES_PER_HOUR = 60;

/** Booked against scheduled hours per employee, most booked first. */
export function EmployeeLoadChart({ overview }: EmployeeLoadChartProps) {
  const { t } = useTranslate();
  const formatNumber = useFormatNumber();
  const isLoading = overview === undefined;
  const load = overview?.employeeLoad;

  const chart = useMemo(() => {
    const rows = load ?? [];
    // The axis holds ids: a band scale merges equal values, so two employees
    // with the same name would share one bar.
    const ids = rows.map(({ employeeId }) => employeeId);
    const nameById = new Map(
      rows.map((row) => [row.employeeId, formatFullName(row)]),
    );
    const booked = rows.map(
      ({ bookedMinutes }) => bookedMinutes / MINUTES_PER_HOUR,
    );
    const working = rows.map(
      ({ workingMinutes }) => workingMinutes / MINUTES_PER_HOUR,
    );
    const rowsHeight = rows.length * ROW_HEIGHT + CHART_CHROME_HEIGHT;
    const height = Math.max(MIN_CHART_HEIGHT, rowsHeight);

    return { rows, ids, nameById, booked, working, height };
  }, [load]);

  const formatName = (employeeId: string) =>
    chart.nameById.get(employeeId) ?? '';

  const formatHours = (hours: number | null) => {
    const value = formatNumber(hours ?? 0, { maximumFractionDigits: 1 });

    return t('dashboard-chart-hours', { value });
  };

  // The booked bar's tooltip also names the share of working time.
  const formatBooked = (hours: number | null, dataIndex: number) => {
    const row = chart.rows[dataIndex];
    const hoursText = formatHours(hours);
    const isWorking = row !== undefined && row.workingMinutes > 0;
    if (!isWorking) return hoursText;

    const share = formatNumber(row.bookedMinutes / row.workingMinutes, {
      style: 'percent',
      maximumFractionDigits: 0,
    });

    return t('dashboard-chart-hours-share', { hours: hoursText, share });
  };

  const isEmpty = !isLoading && chart.rows.length === 0;

  return (
    <DashboardCard
      title={t('dashboard-chart-employee-load')}
      isEmpty={isEmpty}
      emptyTitle={t('dashboard-chart-employee-load-empty')}
      data-testid="dashboard-chart-employee-load"
    >
      <BarChart
        className={styles.bars}
        height={chart.height}
        loading={isLoading}
        layout="horizontal"
        yAxis={[
          {
            scaleType: 'band',
            data: chart.ids,
            valueFormatter: (employeeId: string) => formatName(employeeId),
            width: 120,
          },
        ]}
        xAxis={[{ valueFormatter: (hours: number) => formatHours(hours) }]}
        series={[
          {
            id: 'booked',
            label: t('dashboard-chart-booked'),
            color: BOOKED_COLOR,
            data: chart.booked,
            valueFormatter: (hours, { dataIndex }) =>
              formatBooked(hours, dataIndex),
          },
          {
            id: 'working',
            label: t('dashboard-chart-working'),
            color: WORKING_COLOR,
            data: chart.working,
            valueFormatter: (hours) => formatHours(hours),
          },
        ]}
        borderRadius={4}
        grid={{ vertical: true }}
        slotProps={{ legend: { direction: 'horizontal' } }}
      />
    </DashboardCard>
  );
}
