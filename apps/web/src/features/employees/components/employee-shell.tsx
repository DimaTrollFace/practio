import { ArrowBackOutlined } from '@mui/icons-material';
import { Button, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';
import { HeaderActions } from '@/shared/components/header-actions';
import { InnerPage } from '@/shared/components/inner-page';
import { EmployeeTabs } from './employee-tabs';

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
          <HeaderActions>
            {/* History back keeps the list's filters; tab switches replace history. */}
            <Button
              onClick={goBack}
              variant="outlined"
              startIcon={<ArrowBackOutlined />}
              data-testid="employee-back"
            >
              {t('employee-back')}
            </Button>
          </HeaderActions>
        </>
      }
      top={<EmployeeTabs employeeId={employeeId} />}
    >
      {children}
    </InnerPage>
  );
}
