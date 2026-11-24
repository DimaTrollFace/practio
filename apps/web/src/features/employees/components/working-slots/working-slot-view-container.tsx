import { Permission } from '@practio/permissions';
import { toast } from 'react-toastify';
import { useTypedParams } from 'react-router-typesafe-routes';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useHasPermission } from '@/entities/session';
import {
  useDeleteWorkingSlotMutation,
  type WorkingSlotDto,
} from '../../api/working-slots';
import {
  BaseWorkingSlotView,
  type BaseWorkingSlotsViewProps,
} from '../base-working-slots';

// One saved slot: its times, with edit and delete for users who may change it.
export function WorkingSlotViewContainer({
  slot,
  onEdit,
}: BaseWorkingSlotsViewProps<WorkingSlotDto>) {
  const { t } = useTranslate();
  const hasPermission = useHasPermission();
  const { id: employeeId } = useTypedParams(routes.employees.detail);
  const [deleteWorkingSlot] = useDeleteWorkingSlotMutation();

  const onDelete = async () => {
    const result = await deleteWorkingSlot({ employeeId, slotId: slot.id });

    if (isRtkApiError(result)) {
      toast.error(t('employee-schedule-slot-delete-failed'));
    }
  };

  const canWrite = hasPermission(Permission.EmployeesWrite);

  return (
    <BaseWorkingSlotView
      slot={slot}
      onEdit={onEdit}
      onDelete={onDelete}
      disabled={!canWrite}
    />
  );
}
