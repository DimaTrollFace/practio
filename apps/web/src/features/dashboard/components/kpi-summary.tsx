import clsx from 'clsx';
import type { ComponentProps } from 'react';
import { KPI_DEFINITIONS } from '../constants/kpi-definitions';
import type { ReportOverview } from '../types/report-overview';
import { KpiTile } from './kpi-tile';
import styles from './kpi-summary.module.scss';

interface KpiSummaryProps extends ComponentProps<'div'> {
  /** Undefined while it loads: the tiles show placeholders. */
  overview: ReportOverview | undefined;
}

/** Every KPI of the period, each compared with the period before. */
export function KpiSummary({ overview, className, ...rest }: KpiSummaryProps) {
  const current = overview?.kpis.current;
  const previous = overview?.kpis.previous;

  return (
    <div className={clsx(styles.root, className)} {...rest}>
      {KPI_DEFINITIONS.map((definition) => (
        <KpiTile
          key={definition.key}
          definition={definition}
          current={current?.[definition.key]}
          previous={previous?.[definition.key]}
          data-testid={`dashboard-kpi-${definition.key}`}
        />
      ))}
    </div>
  );
}
