import { Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { InnerPage } from '@/shared/components/inner-page';
import { useTranslate } from '@/shared/i18n';
import { ProfileTabs } from './profile-tabs';

export interface ProfileShellProps {
  children: ReactNode;
}

// The frame of the profile: title, tabs, and the tab content.
// The page is opened from the user menu, so it has no back button.
export function ProfileShell({ children }: ProfileShellProps) {
  const { t } = useTranslate();

  return (
    <InnerPage
      header={
        <Typography
          variant="h4"
          component="h1"
          noWrap
          data-testid="profile-title"
        >
          {t('profile-title')}
        </Typography>
      }
      top={<ProfileTabs />}
    >
      {children}
    </InnerPage>
  );
}
