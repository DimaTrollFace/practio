import { Skeleton, Tooltip, Typography } from '@mui/material';
import { dayjs } from '@practio/dates';
import { type CSSProperties, useMemo } from 'react';
import { useDateLocale, useFormatNumber, useTranslate } from '@/shared/i18n';
import { HEATMAP_COLORS } from '../constants/chart-colors';
import type { ReportOverview } from '../types/report-overview';
import { buildHeatmap, type HeatmapCell } from '../utils/build-heatmap';
import { DashboardCard } from './dashboard-card';
import styles from './busiest-times-heatmap.module.scss';

interface BusiestTimesHeatmapProps {
  /** Undefined while it loads. */
  overview: ReportOverview | undefined;
}

// 2024-01-01 was a Monday: day N of the ISO week is that date plus N - 1.
const A_MONDAY = '2024-01-01';

/** Booked appointments by weekday and starting hour; darker is busier. */
export function BusiestTimesHeatmap({ overview }: BusiestTimesHeatmapProps) {
  const { t } = useTranslate();
  const locale = useDateLocale();
  const formatNumber = useFormatNumber();
  const isLoading = overview === undefined;
  const counts = overview?.busiestTimes;
  const heatmap = useMemo(() => buildHeatmap(counts ?? []), [counts]);
  const isEmpty = !isLoading && heatmap.max === 0;
  const gridStyle = {
    '--hours': heatmap.hours.length,
  } as CSSProperties;

  const formatWeekday = (dayOfWeek: number, pattern: string) =>
    dayjs
      .utc(A_MONDAY)
      .add(dayOfWeek - 1, 'day')
      .locale(locale)
      .format(pattern);

  // Not formatTime: the last cell of the day ends at 24:00.
  const formatHour = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

  const describeCell = (dayOfWeek: number, cell: HeatmapCell) => {
    const day = formatWeekday(dayOfWeek, 'dddd');
    const from = formatHour(cell.hour);
    const to = formatHour(cell.hour + 1);
    // `count` picks the plural form; `value` is the number as shown.
    const value = formatNumber(cell.count);

    return t('dashboard-chart-busiest-cell', {
      day,
      from,
      to,
      value,
      count: cell.count,
    });
  };

  const toCellStyle = (cell: HeatmapCell) => {
    const isEmpty = cell.level === 0;
    if (isEmpty) return undefined;

    const color = HEATMAP_COLORS[cell.level - 1];

    return { background: color };
  };

  const renderGrid = () => (
    <div
      className={styles.grid}
      style={gridStyle}
      role="table"
      aria-label={t('dashboard-chart-busiest')}
    >
      <span role="row" className={styles.row}>
        <span role="columnheader" />
        {heatmap.hours.map((hour) => (
          <span
            key={hour}
            role="columnheader"
            className={styles.hour}
            aria-label={formatHour(hour)}
          >
            {hour}
          </span>
        ))}
      </span>
      {heatmap.rows.map(({ dayOfWeek, cells }) => (
        <span key={dayOfWeek} role="row" className={styles.row}>
          <Typography
            role="rowheader"
            variant="caption"
            color="text.secondary"
            className={styles.weekday}
          >
            {formatWeekday(dayOfWeek, 'ddd')}
          </Typography>
          {cells.map((cell) => {
            const label = describeCell(dayOfWeek, cell);

            return (
              <Tooltip key={cell.hour} title={label} disableInteractive>
                <span
                  role="cell"
                  className={styles.cell}
                  style={toCellStyle(cell)}
                  aria-label={label}
                  data-level={cell.level}
                  data-testid="dashboard-chart-busiest-cell"
                />
              </Tooltip>
            );
          })}
        </span>
      ))}
    </div>
  );

  const renderLegend = () => (
    <div className={styles.legend} aria-hidden>
      <Typography variant="caption" color="text.secondary">
        {t('dashboard-chart-fewer')}
      </Typography>
      <span className={styles.swatch} />
      {HEATMAP_COLORS.map((color) => (
        <span
          key={color}
          className={styles.swatch}
          style={{ background: color }}
        />
      ))}
      <Typography variant="caption" color="text.secondary">
        {t('dashboard-chart-more')}
      </Typography>
    </div>
  );

  return (
    <DashboardCard
      title={t('dashboard-chart-busiest')}
      isEmpty={isEmpty}
      data-testid="dashboard-chart-busiest"
    >
      {isLoading ? (
        <Skeleton variant="rounded" height={240} />
      ) : (
        <div className={styles.root}>
          {renderGrid()}
          {renderLegend()}
        </div>
      )}
    </DashboardCard>
  );
}
