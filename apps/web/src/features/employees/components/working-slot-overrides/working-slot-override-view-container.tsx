import { Permission } from '@practio/permissions';
import { toast } from 'react-toastify';
import { useTypedParams } from 'react-router-typesafe-routes';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { routes } from '@/shared/config/routes';
import { useCheckPermission } from '@/entities/session';
import { useDeleteWorkingSlotOverrideMutation } from '../../api/working-slot-overrides';
import type { WorkingSlotOverrideSchedule } from '../../utils/working-slot-override-schedule';
import {
  BaseWorkingSlotView,
  type BaseWorkingSlotsViewProps,
} from '../base-working-slots';

// One saved override: its times, with edit and delete for users who may
// change it.
export function WorkingSlotOverrideViewContainer({
  slot,
  onEdit,
}: BaseWorkingSlotsViewProps<WorkingSlotOverrideSchedule>) {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const { id: employeeId } = useTypedParams(routes.employees.detail);
  const [deleteOverride] = useDeleteWorkingSlotOverrideMutation();

  const onDelete = async () => {
    const result = await deleteOverride({ employeeId, overrideId: slot.id });

    if (isRtkApiError(result)) {
      toast.error(t('employee-schedule-override-delete-failed'));
    }
  };

  const isWriteAllowed = checkIsPermitted(Permission.EmployeesWrite);

  return (
    <BaseWorkingSlotView
      slot={slot}
      onEdit={onEdit}
      onDelete={onDelete}
      disabled={!isWriteAllowed}
    />
  );
}
