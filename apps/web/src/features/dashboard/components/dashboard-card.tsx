import { Paper, Typography } from '@mui/material';
import clsx from 'clsx';
import type { ComponentProps, ReactNode } from 'react';
import styles from './dashboard-card.module.scss';

interface DashboardCardProps extends Omit<ComponentProps<'section'>, 'title'> {
  title: ReactNode;
  /** Controls on the right of the title, such as a toggle or a link. */
  actions?: ReactNode;
  /** Spans both columns of the dashboard grid. */
  isFullWidth?: boolean;
}

export function DashboardCard({
  title,
  actions,
  isFullWidth = false,
  className,
  children,
  ...rest
}: DashboardCardProps) {
  const span = isFullWidth ? 'full' : undefined;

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
      <div className={styles.body}>{children}</div>
    </Paper>
  );
}
