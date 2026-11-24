import { Tab, Tabs } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';

type PatientTab = 'general';

export interface PatientTabsProps {
  /** Missing while creating: the tabs point at the create page until the patient is saved. */
  patientId?: string;
}

// Each tab is a route, so the URL decides which one is selected. Only General
// exists for now; later sections (e.g. medical records) join it here.
export function PatientTabs({ patientId }: PatientTabsProps) {
  const { t } = useTranslate();
  const selected: PatientTab = 'general';

  const pathTo = (tab: PatientTab) =>
    patientId
      ? routes.patients.detail[tab].$buildPath({ params: { id: patientId } })
      : routes.patients.new.$buildPath({});

  return (
    <Tabs value={selected} aria-label={t('patient-tabs-label')}>
      <Tab
        value="general"
        label={t('patient-tab-general')}
        component={RouterLink}
        to={pathTo('general')}
        replace
        data-testid="patient-tab-general"
      />
    </Tabs>
  );
}
