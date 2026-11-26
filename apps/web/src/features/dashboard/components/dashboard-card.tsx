import { InsertChartOutlined } from '@mui/icons-material';
import { Paper, Typography } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps, ReactNode } from 'react';
import { PageState } from '@/shared/components/page-state';
import { useTranslate } from '@/shared/i18n';
import styles from './dashboard-card.module.scss';

interface DashboardCardProps extends Omit<ComponentProps<'section'>, 'title'> {
  title: ReactNode;
  /** Controls on the right of the title, such as a toggle or a link. */
  actions?: ReactNode;
  /** Spans both columns of the dashboard grid. */
  isFullWidth?: boolean;
  /** Nothing to show for the period: the empty state replaces the children. */
  isEmpty?: boolean;
  /** What is missing, such as "No appointments in this period." */
  emptyTitle?: ReactNode;
}

export function DashboardCard({
  title,
  actions,
  isFullWidth = false,
  isEmpty = false,
  emptyTitle,
  className,
  children,
  ...rest
}: DashboardCardProps) {
  const { t } = useTranslate();
  const span = isFullWidth ? 'full' : undefined;
  const shownEmptyTitle = emptyTitle ?? t('dashboard-chart-empty');

  return (
    <Paper
      component="section"
      className={clsx(styles.root, className)}
      data-span={span}
      {...rest}
    >
      <header className={styles.header}>
        <Typography variant="h6" component="h2" noWrap>
          {title}
        </Typography>
        {actions}
      </header>
      <div className={styles.body}>
        {isEmpty ? (
          <PageState
            icon={<InsertChartOutlined />}
            title={shownEmptyTitle}
            data-testid="dashboard-card-empty"
          />
        ) : (
          children
        )}
      </div>
    </Paper>
  );
}
