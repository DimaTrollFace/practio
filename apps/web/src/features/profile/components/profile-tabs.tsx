import { Tab, Tabs } from '@mui/material';
import { Link as RouterLink, useMatch } from 'react-router';
import { routes } from '@/shared/config/routes';
import { useTranslate } from '@/shared/i18n';

type ProfileTab = 'general' | 'security';

// Each tab is a route, so the URL decides which one is selected. Tabs replace
// history, so Back leaves the profile instead of stepping through tabs.
export function ProfileTabs() {
  const { t } = useTranslate();
  const securityMatch = useMatch(routes.profile.security.$path());
  const isOnSecurity = securityMatch !== null;
  const selected: ProfileTab = isOnSecurity ? 'security' : 'general';

  return (
    <Tabs value={selected} aria-label={t('profile-tabs-label')}>
      <Tab
        value="general"
        label={t('profile-tab-general')}
        component={RouterLink}
        to={routes.profile.general.$buildPath({})}
        replace
        data-testid="profile-tab-general"
      />
      <Tab
        value="security"
        label={t('profile-tab-security')}
        component={RouterLink}
        to={routes.profile.security.$buildPath({})}
        replace
        data-testid="profile-tab-security"
      />
    </Tabs>
  );
}
