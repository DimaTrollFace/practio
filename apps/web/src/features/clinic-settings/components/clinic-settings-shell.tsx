import { Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslate } from '@/shared/i18n';
import { InnerPage } from '@/shared/components/inner-page';
import { ClinicSettingsTabs } from './clinic-settings-tabs';

export interface ClinicSettingsShellProps {
  children: ReactNode;
}

// The frame of the clinic settings: title, tabs, and the tab content.
// The page is opened from the navigation, so it has no back button.
export function ClinicSettingsShell({ children }: ClinicSettingsShellProps) {
  const { t } = useTranslate();

  return (
    <InnerPage
      header={
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="clinic-settings-title"
        >
          {t('clinic-settings-title')}
        </Typography>
      }
      top={<ClinicSettingsTabs />}
    >
      {children}
    </InnerPage>
  );
}
