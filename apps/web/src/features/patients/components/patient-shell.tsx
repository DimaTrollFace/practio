import { ArrowBackOutlined } from '@mui/icons-material';
import { Button, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useGoBack } from '@/shared/hooks/use-go-back';
import { HeaderActions } from '@/shared/components/header-actions';
import { InnerPage } from '@/shared/components/inner-page';
import { PatientTabs } from './patient-tabs';

export interface PatientShellProps {
  title: string;
  /** Missing while creating. */
  patientId?: string;
  children: ReactNode;
}

// The frame around both create and edit: title, back button, tabs, and the tab content.
export function PatientShell({
  title,
  patientId,
  children,
}: PatientShellProps) {
  const { t } = useTranslate();
  const goBack = useGoBack(routes.patients.$buildPath({}));

  return (
    <InnerPage
      header={
        <>
          <Typography
            variant="h4"
            component="h1"
            noWrap
            data-testid="patient-title"
          >
            {title}
          </Typography>
          <HeaderActions>
            {/* History back keeps the list's filters; tab switches replace history. */}
            <Button
              onClick={goBack}
              variant="outlined"
              startIcon={<ArrowBackOutlined />}
              data-testid="patient-back"
            >
              {t('patient-back')}
            </Button>
          </HeaderActions>
        </>
      }
      top={<PatientTabs patientId={patientId} />}
    >
      {children}
    </InnerPage>
  );
}
