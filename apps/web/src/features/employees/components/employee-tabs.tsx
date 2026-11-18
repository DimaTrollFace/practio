import { Tab, Tabs } from '@mui/material';
import { Link as RouterLink, useMatch } from 'react-router';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/router';

type EmployeeTab = 'general' | 'schedules';

export interface EmployeeTabsProps {
  /** Missing while creating: only General exists until the employee is saved. */
  employeeId?: string;
}

// Each tab is a route, so the URL decides which one is selected.
export function EmployeeTabs({ employeeId }: EmployeeTabsProps) {
  const { t } = useTranslate();
  const onSchedules = useMatch(routes.employees.detail.schedules.$path());
  const selected: EmployeeTab = onSchedules ? 'schedules' : 'general';

  const pathTo = (tab: EmployeeTab) =>
    employeeId
      ? routes.employees.detail[tab].$buildPath({ params: { id: employeeId } })
      : routes.employees.new.$buildPath({});

  return (
    <Tabs value={selected} aria-label={t('employee-tabs-label')}>
      <Tab
        value="general"
        label={t('employee-tab-general')}
        component={RouterLink}
        to={pathTo('general')}
        data-testid="employee-tab-general"
      />
      <Tab
        value="schedules"
        label={t('employee-tab-schedules')}
        component={RouterLink}
        to={pathTo('schedules')}
        disabled={!employeeId}
        data-testid="employee-tab-schedules"
      />
    </Tabs>
  );
}
