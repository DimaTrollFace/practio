import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded';
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import { Paper, Skeleton, Typography } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { useFormatNumber, useTranslate } from '@/shared/i18n';
import type { KpiDefinition } from '../constants/kpi-definitions';
import {
  computeKpiChange,
  type KpiChange,
  KpiFormat,
  KpiTrend,
} from '../utils/kpi-change';
import styles from './kpi-tile.module.scss';

interface KpiTileProps extends ComponentProps<'div'> {
  definition: KpiDefinition;
  /** Undefined while the report loads. */
  current: number | null | undefined;
  previous: number | null | undefined;
}

const TREND_ICONS = {
  [KpiTrend.Up]: ArrowUpwardRoundedIcon,
  [KpiTrend.Down]: ArrowDownwardRoundedIcon,
  [KpiTrend.Flat]: RemoveRoundedIcon,
};

function toTone(change: KpiChange): string {
  if (change.trend === KpiTrend.Flat) return 'neutral';

  return change.isImprovement ? 'good' : 'bad';
}

/** One KPI: its value for the period and how it moved since the previous one. */
export function KpiTile({
  definition,
  current,
  previous,
  className,
  ...rest
}: KpiTileProps) {
  const { t } = useTranslate();
  const formatNumber = useFormatNumber();
  const { key, format, isHigherBetter, Icon } = definition;
  const isLoading = current === undefined;
  const isPercent = format === KpiFormat.Percent;
  const label = t(`dashboard-kpi-${key}`);

  const formatValue = (value: number | null) => {
    if (value === null) return '—';
    if (!isPercent) return formatNumber(value);

    return formatNumber(value, { style: 'percent', maximumFractionDigits: 1 });
  };

  const formatChange = ({ value }: KpiChange) => {
    if (!isPercent) {
      return formatNumber(value, {
        style: 'percent',
        maximumFractionDigits: 0,
        signDisplay: 'exceptZero',
      });
    }

    const points = formatNumber(value * 100, {
      maximumFractionDigits: 1,
      signDisplay: 'exceptZero',
    });

    return t('dashboard-kpi-points', { points });
  };

  const renderChange = () => {
    const change = computeKpiChange({
      current: current ?? null,
      previous: previous ?? null,
      format,
      isHigherBetter,
    });
    if (!change) {
      return (
        <Typography variant="caption" color="text.secondary">
          {t('dashboard-kpi-no-comparison')}
        </Typography>
      );
    }

    const TrendIcon = TREND_ICONS[change.trend];

    return (
      <span className={styles.change} data-tone={toTone(change)}>
        <TrendIcon fontSize="inherit" />
        <Typography
          className={styles.changeValue}
          variant="caption"
          component="span"
        >
          {formatChange(change)}
        </Typography>
        <Typography variant="caption" component="span" color="text.secondary">
          {t('dashboard-kpi-vs-previous')}
        </Typography>
      </span>
    );
  };

  return (
    <Paper className={clsx(styles.root, className)} {...rest}>
      <span className={styles.header}>
        <Typography variant="body2" color="text.secondary" noWrap>
          {label}
        </Typography>
        <span className={styles.icon}>
          <Icon fontSize="small" />
        </span>
      </span>
      {isLoading ? (
        <>
          <Skeleton variant="text" width="50%" height={40} />
          <Skeleton variant="text" width="70%" />
        </>
      ) : (
        <>
          <Typography variant="h4" component="p" data-testid="kpi-value">
            {formatValue(current)}
          </Typography>
          {renderChange()}
        </>
      )}
    </Paper>
  );
}
