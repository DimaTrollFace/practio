import type { DayOfWeek } from '@practio/dates';
import type { ComponentType } from 'react';
import { useOpen } from '@/shared/ui';
import type {
  BaseWorkingSlotsEditProps,
  BaseWorkingSlotsViewProps,
  WorkingSlotSchedule,
  WorkingSlot,
} from './types';

interface BaseWorkingSlotExistContainerProps<S extends WorkingSlotSchedule> {
  dayOfWeek: DayOfWeek;
  slot: WorkingSlot<S>;
  ComponentViewContainer: ComponentType<BaseWorkingSlotsViewProps<S>>;
  ComponentEditContainer: ComponentType<BaseWorkingSlotsEditProps<S>>;
}

export const BaseWorkingSlotExistContainer = <S extends WorkingSlotSchedule>(
  props: BaseWorkingSlotExistContainerProps<S>,
) => {
  const { dayOfWeek, slot, ComponentViewContainer, ComponentEditContainer } =
    props;

  const stateEdit = useOpen();

  if (stateEdit.isOpen) {
    return (
      <ComponentEditContainer
        dayOfWeek={dayOfWeek}
        slot={slot}
        onView={stateEdit.onClose}
      />
    );
  }

  return (
    <ComponentViewContainer
      dayOfWeek={dayOfWeek}
      slot={slot}
      onEdit={stateEdit.onOpen}
    />
  );
};
