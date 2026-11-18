import { ArrowBackOutlined } from '@mui/icons-material';
import { Button, Divider, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';
import { HeaderSlotContent } from '@/shared/ui';
import { EmployeeTabs } from './employee-tabs';
import styles from './employee-shell.module.scss';

export interface EmployeeShellProps {
  title: string;
  /** Missing while creating. */
  employeeId?: string;
  children: ReactNode;
}

// The frame around both create and edit: title, back link, tabs, and the tab content.
export function EmployeeShell({
  title,
  employeeId,
  children,
}: EmployeeShellProps) {
  const { t } = useTranslate();

  return (
    <>
      <HeaderSlotContent>
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="employee-title"
        >
          {title}
        </Typography>
        {/* A link, not history back: tab switches add history entries. */}
        <Button
          className={styles.back}
          component={RouterLink}
          to={routes.employees.$buildPath({})}
          variant="outlined"
          startIcon={<ArrowBackOutlined />}
          data-testid="employee-back"
        >
          {t('employee-back')}
        </Button>
        {/* Separates the page's actions from the account menu. */}
        <Divider className={styles.divider} orientation="vertical" flexItem />
      </HeaderSlotContent>
      <div className={styles.root}>
        <Paper className={styles.card}>
          <div className={styles.tabs}>
            <EmployeeTabs employeeId={employeeId} />
          </div>
          <div className={styles.content}>{children}</div>
        </Paper>
      </div>
    </>
  );
}
