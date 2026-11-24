import type { ComponentType } from 'react';
import { useOpen } from '@/shared/hooks/use-open';
import { BaseWorkingSlotNew } from './base-working-slot-new';
import type { BaseWorkingSlotsCreateProps } from './types';

interface BaseWorkingSlotNewContainerProps {
  dayOfWeek: number;
  date: Date;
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
