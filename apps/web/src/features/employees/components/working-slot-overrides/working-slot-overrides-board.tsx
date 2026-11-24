import clsx from 'clsx';
import { type ComponentProps, useMemo } from 'react';
import { Loading } from '@/shared/components/loading';
import { useWorkingSlotOverridesQuery } from '../../api/working-slot-overrides';
import type { Week } from '@/shared/hooks/use-week';
import { toWorkingSlotOverrideSchedule } from '../../utils/working-slot-override-schedule';
import { BaseWorkingSlots } from '../base-working-slots';
import { EmployeeLoadError } from '../employee-load-error';
import { WorkingSlotOverrideCreateContainer } from './working-slot-override-create-container';
import { WorkingSlotOverrideEditContainer } from './working-slot-override-edit-container';
import { WorkingSlotOverrideViewContainer } from './working-slot-override-view-container';
import styles from './working-slot-overrides-board.module.scss';

/** Any `div` props; they go to the root. */
export type WorkingSlotOverridesBoardProps = ComponentProps<'div'> & {
  employeeId: string;
  week: Week;
  orientation: 'vertical' | 'horizontal';
  readOnly: boolean;
};

// The employee's overrides on the days of `week`, loaded by the board itself
// so a failed load leaves the rest of the tab usable.
export function WorkingSlotOverridesBoard({
  employeeId,
  week,
  orientation,
  readOnly,
  className,
  ...rest
}: WorkingSlotOverridesBoardProps) {
  const { data, error, isLoading, refetch } = useWorkingSlotOverridesQuery({
    employeeId,
    from: week.from,
    to: week.to,
  });
  const schedules = useMemo(
    () => data?.map(toWorkingSlotOverrideSchedule),
    [data],
  );

  const rootProps = { ...rest, className: clsx(styles.root, className) };

  if (isLoading) {
    return (
      <div {...rootProps}>
        <div className={styles.loading}>
          <Loading data-testid="working-slot-overrides-loading" />
        </div>
      </div>
    );
  }

  if (!schedules) {
    return (
      <div {...rootProps}>
        <EmployeeLoadError error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div {...rootProps}>
      <BaseWorkingSlots
        schedules={schedules}
        dates={week.dates}
        isDateShown
        orientation={orientation}
        readOnly={readOnly}
        ComponentCreateContainer={WorkingSlotOverrideCreateContainer}
        ComponentViewContainer={WorkingSlotOverrideViewContainer}
        ComponentEditContainer={WorkingSlotOverrideEditContainer}
      />
    </div>
  );
}
