import { useMediaQuery, useTheme } from '@mui/material';
import { Permission } from '@practio/permissions';
import { useTypedParams } from 'react-router-typesafe-routes';
import { routes } from '@/shared/router';
import { useHasPermission } from '@/shared/session';
import { Loading } from '@/shared/ui';
import { useWorkingSlotsQuery } from '../api/working-slots';
import { BaseWorkingSlots } from '../components/base-working-slots';
import { EmployeeLoadError } from '../components/employee-load-error';
import {
  WorkingSlotCreateContainer,
  WorkingSlotEditContainer,
  WorkingSlotViewContainer,
} from '../components/working-slots';
import styles from './employee-schedules-tab.module.scss';

// The employee's weekly working slots, loaded by the tab itself.
export function EmployeeSchedulesTab() {
  const { id } = useTypedParams(routes.employees.detail);
  const { data: slots, error, isLoading, refetch } = useWorkingSlotsQuery(id);
  const hasPermission = useHasPermission();
  const theme = useTheme();
  // Seven columns don't fit a narrow screen: stack the days instead.
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <Loading data-testid="employee-schedules-loading" />
      </div>
    );
  }

  if (!slots) {
    return <EmployeeLoadError error={error} onRetry={refetch} />;
  }

  return (
    <div className={styles.root} data-testid="employee-schedules">
      {/* TODO: pass the clinic's time zone once the web app knows it; until
          then the browser's zone is used. */}
      <BaseWorkingSlots
        schedules={slots}
        orientation={isNarrow ? 'vertical' : 'horizontal'}
        readOnly={!hasPermission(Permission.EmployeesWrite)}
        ComponentCreateContainer={WorkingSlotCreateContainer}
        ComponentViewContainer={WorkingSlotViewContainer}
        ComponentEditContainer={WorkingSlotEditContainer}
      />
    </div>
  );
}
