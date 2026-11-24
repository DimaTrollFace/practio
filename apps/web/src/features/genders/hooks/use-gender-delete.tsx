import type { ReactNode } from 'react';
import { toast } from 'react-toastify';
import { isRtkApiError } from '@/shared/api';
import { useTranslate } from '@/shared/i18n';
import { DialogConfirm } from '@/shared/components/confirm-dialog';
import { useOpen } from '@/shared/hooks/use-open';
import { useDeleteGenderMutation } from '../api/genders-api';
import type { Gender } from '@/entities/gender';

const CONFLICT = 409;

export interface UseGenderDeleteOptions {
  gender: Gender;
  /** Runs after a successful delete, e.g. to close the edit dialog. */
  onDeleted?: () => void;
}

export interface UseGenderDeleteResult {
  /** Asks for confirmation; the delete runs on agree. */
  onDelete: () => void;
  /** The confirmation dialog; render it next to the button. */
  dialog: ReactNode;
}

// The delete flow without the button. The dialog stays open with a progress
// bar until the request settles.
export function useGenderDelete({
  gender,
  onDeleted,
}: UseGenderDeleteOptions): UseGenderDeleteResult {
  const { t } = useTranslate();
  const { isOpen, onOpen, onClose } = useOpen();
  const [deleteGender, { isLoading }] = useDeleteGenderMutation();

  const handleAgree = async () => {
    const result = await deleteGender(gender.id);
    onClose();

    if (isRtkApiError(result)) {
      // The API refuses while patients still have this gender.
      const isInUse = 'code' in result.error && result.error.code === CONFLICT;
      toast.error(
        t(isInUse ? 'gender-delete-in-use' : 'gender-delete-failed', {
          title: gender.title,
        }),
      );
      return;
    }

    toast.success(t('gender-deleted', { title: gender.title }));
    onDeleted?.();
  };

  const dialog = isOpen ? (
    <DialogConfirm
      title={t('gender-delete-title')}
      isLoading={isLoading}
      onAgree={handleAgree}
      onDecline={onClose}
      ButtonAgreeProps={{ color: 'error', children: t('action-delete') }}
    >
      {t('gender-delete-message', { title: gender.title })}
    </DialogConfirm>
  ) : null;

  return { onDelete: onOpen, dialog };
}
