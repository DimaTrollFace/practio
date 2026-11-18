import { ArrowBackOutlined } from '@mui/icons-material';
import { Button, Divider, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import { routes, useGoBack } from '@/shared/router';
import { InnerPage } from '@/shared/ui';
import { EmployeeTabs } from './employee-tabs';
import styles from './employee-shell.module.scss';

export interface EmployeeShellProps {
  title: string;
  /** Missing while creating. */
  employeeId?: string;
  children: ReactNode;
}

// The frame around both create and edit: title, back button, tabs, and the tab content.
export function EmployeeShell({
  title,
  employeeId,
  children,
}: EmployeeShellProps) {
  const { t } = useTranslate();
  const goBack = useGoBack(routes.employees.$buildPath({}));

  return (
    <InnerPage
      header={
        <>
          <Typography
            variant="h4"
            component="h1"
            noWrap
            data-testid="employee-title"
          >
            {title}
          </Typography>
          {/* History back keeps the list's filters; tab switches replace history. */}
          <Button
            className={styles.back}
            onClick={goBack}
            variant="outlined"
            startIcon={<ArrowBackOutlined />}
            data-testid="employee-back"
          >
            {t('employee-back')}
          </Button>
          {/* Separates the page's actions from the account menu. */}
          <Divider className={styles.divider} orientation="vertical" flexItem />
        </>
      }
      top={<EmployeeTabs employeeId={employeeId} />}
    >
      {children}
    </InnerPage>
  );
}
