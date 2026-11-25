import { Permission } from '@practio/permissions';
import type { ReactNode } from 'react';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { useCurrentUserQuery, useCheckPermission } from '@/entities/session';
import { DialogConfirm } from '@/shared/components/confirm-dialog';
import { useOpen } from '@/shared/hooks/use-open';
import { useDeleteEmployeeMutation } from '../api/employees-api';
import {
  type Employee,
  type UserErrorCode,
  userErrorCode,
} from '@/entities/employee';

export interface UseEmployeeDeleteOptions {
  employee: Pick<Employee, 'id' | 'name'>;
  /** Runs after a successful delete, e.g. to leave the employee's page. */
  onDeleted?: () => void;
}

export interface UseEmployeeDeleteResult {
  /** False without the permission, and on the signed-in user's own account. */
  isDeleteAllowed: boolean;
  /** Asks for confirmation; the delete runs on agree. */
  onDelete: () => void;
  /** The confirmation dialog; render it next to the button. */
  dialog: ReactNode;
}

// The delete flow without the button, so each place picks its own button.
// The dialog stays open with a progress bar until the request settles.
export function useEmployeeDelete({
  employee,
  onDeleted,
}: UseEmployeeDeleteOptions): UseEmployeeDeleteResult {
  const { t } = useTranslate();
  const checkIsPermitted = useCheckPermission();
  const { data: currentUser } = useCurrentUserQuery();
  const { isOpen, onOpen, onClose } = useOpen();
  const [deleteEmployee, { isLoading }] = useDeleteEmployeeMutation();

  // The API refuses to delete your own account.
  const isDeleteAllowed =
    checkIsPermitted(Permission.EmployeesWrite) &&
    currentUser !== undefined &&
    currentUser.id !== employee.id;

  const handleAgree = async () => {
    const result = await deleteEmployee(employee.id);
    onClose();

    if (isRtkApiError(result)) {
      const data = 'data' in result.error ? result.error.data : undefined;
      const code = userErrorCode(data);
      const messageKey = deleteErrorKey(code);
      // The id is the toast's element id, which e2e tests find it by.
      toast.error(t(messageKey), { toastId: messageKey });
      return;
    }

    toast.success(t('employee-deleted', { name: employee.name }));
    onDeleted?.();
  };

  const dialog = isOpen ? (
    <DialogConfirm
      title={t('employee-delete-title')}
      isLoading={isLoading}
      onAgree={handleAgree}
      onDecline={onClose}
      ButtonAgreeProps={{ color: 'error', children: t('action-delete') }}
    >
      {t('employee-delete-message', { name: employee.name })}
    </DialogConfirm>
  ) : null;

  return { isDeleteAllowed, onDelete: onOpen, dialog };
}

function deleteErrorKey(code: UserErrorCode | undefined): string {
  if (code === 'user-self-delete') return 'employee-delete-self';
  if (code === 'user-has-appointments')
    return 'employee-delete-has-appointments';

  return 'employee-delete-failed';
}
