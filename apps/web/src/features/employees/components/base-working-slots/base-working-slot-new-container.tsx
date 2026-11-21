import type { Dayjs } from '@practio/dates';
import type { ComponentType } from 'react';
import { useOpen } from '@/shared/ui';
import { BaseWorkingSlotNew } from './base-working-slot-new';
import type { BaseWorkingSlotsCreateProps } from './types';

interface BaseWorkingSlotNewContainerProps {
  dayOfWeek: number;
  date: Dayjs;
  ComponentCreateContainer: ComponentType<BaseWorkingSlotsCreateProps>;
}

export const BaseWorkingSlotNewContainer = (
  props: BaseWorkingSlotNewContainerProps,
) => {
  const { dayOfWeek, date, ComponentCreateContainer } = props;

  const stateCreate = useOpen();

  if (stateCreate.isOpen) {
    return (
      <ComponentCreateContainer
        dayOfWeek={dayOfWeek}
        date={date}
        onClose={stateCreate.onClose}
      />
    );
  }

  return <BaseWorkingSlotNew onNew={stateCreate.onOpen} />;
};
