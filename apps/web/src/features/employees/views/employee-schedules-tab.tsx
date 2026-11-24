import { Divider, Typography, useMediaQuery, useTheme } from '@mui/material';
import { Permission } from '@practio/permissions';
import { useState } from 'react';
import { useTypedParams } from 'react-router-typesafe-routes';
import { useToday, useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useHasPermission } from '@/shared/session';
import { Loading } from '@/shared/components/loading';
import { WeekPicker } from '@/shared/components/week-picker';
import { useWorkingSlotsQuery } from '../api/working-slots';
import { BaseWorkingSlots } from '../components/base-working-slots';
import { EmployeeLoadError } from '../components/employee-load-error';
import { WorkingSlotOverridesBoard } from '../components/working-slot-overrides';
import {
  WorkingSlotCreateContainer,
  WorkingSlotEditContainer,
  WorkingSlotViewContainer,
} from '../components/working-slots';
import { useWeek } from '../hooks/use-week';
import styles from './employee-schedules-tab.module.scss';

// The employee's weekly working slots and, below them, the overrides of the
// clinic's current week. Each board loads its own data.
export function EmployeeSchedulesTab() {
  const { t } = useTranslate();
  const { id } = useTypedParams(routes.employees.detail);
  const { data: slots, error, isLoading, refetch } = useWorkingSlotsQuery(id);
  // The clinic's today, not the browser's: near midnight they can differ.
  const today = useToday();
  // Undefined until the user picks a week: then the clinic's current week.
  const [weekAnchor, setWeekAnchor] = useState<Date>(today);
  const week = useWeek(weekAnchor);
  const hasPermission = useHasPermission();
  const readOnly = !hasPermission(Permission.EmployeesWrite);
  const theme = useTheme();
  // Seven columns don't fit a narrow screen: stack the days instead.
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));
  const orientation = isNarrow ? 'vertical' : 'horizontal';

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
      <section
        className={styles.section}
        data-testid="employee-schedule-weekly"
      >
        <div>
          <Typography variant="h5" component="h2">
            {t('employee-schedule-weekly-title')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('employee-schedule-weekly-hint')}
          </Typography>
        </div>
        <div className={styles.board}>
          <BaseWorkingSlots
            schedules={slots}
            dates={week.dates}
            orientation={orientation}
            readOnly={readOnly}
            ComponentCreateContainer={WorkingSlotCreateContainer}
            ComponentViewContainer={WorkingSlotViewContainer}
            ComponentEditContainer={WorkingSlotEditContainer}
          />
        </div>
      </section>
      <Divider />
      <section
        className={styles.section}
        data-testid="employee-schedule-overrides"
      >
        <div className={styles.heading}>
          <div>
            <Typography variant="h5" component="h2">
              {t('employee-schedule-overrides-title')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('employee-schedule-overrides-hint')}
            </Typography>
          </div>
          <WeekPicker value={weekAnchor} onChange={setWeekAnchor} />
        </div>
        <WorkingSlotOverridesBoard
          employeeId={id}
          week={week}
          orientation={orientation}
          readOnly={readOnly}
        />
      </section>
    </div>
  );
}
