import type { DayOfWeek } from '@practio/dates';
import type { ComponentType } from 'react';
import { useOpen } from '@/shared/ui';
import { BaseWorkingSlotNew } from './base-working-slot-new';
import type { BaseWorkingSlotsCreateProps } from './types';

interface BaseWorkingSlotNewContainerProps {
  dayOfWeek: DayOfWeek;
  ComponentCreateContainer: ComponentType<BaseWorkingSlotsCreateProps>;
}

export const BaseWorkingSlotNewContainer = (
  props: BaseWorkingSlotNewContainerProps,
) => {
  const { dayOfWeek, ComponentCreateContainer } = props;

  const stateCreate = useOpen();

  if (stateCreate.isOpen) {
    return (
      <ComponentCreateContainer
        dayOfWeek={dayOfWeek}
        onClose={stateCreate.onClose}
      />
    );
  }

  return <BaseWorkingSlotNew onNew={stateCreate.onOpen} />;
};
