import { Tab, Tabs } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';

type ClinicSettingsTab = 'general';

// Each tab is a route, so the URL decides which one is selected. Only General
// exists for now; more settings become more tabs.
export function ClinicSettingsTabs() {
  const { t } = useTranslate();
  const selected: ClinicSettingsTab = 'general';

  return (
    <Tabs value={selected} aria-label={t('clinic-settings-tabs-label')}>
      <Tab
        value="general"
        label={t('clinic-settings-tab-general')}
        component={RouterLink}
        to={routes.settings.clinic.general.$buildPath({})}
        replace
        data-testid="clinic-settings-tab-general"
      />
    </Tabs>
  );
}
