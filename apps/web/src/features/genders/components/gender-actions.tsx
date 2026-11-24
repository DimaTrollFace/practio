import { DeleteOutlined, EditOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslate } from '@/shared/i18n';
import { useOpen } from '@/shared/hooks/use-open';
import { useGenderDelete } from '../hooks/use-gender-delete';
import type { Gender } from '@/entities/gender';
import { GenderFormDialog } from './gender-form-dialog';
import styles from './gender-actions.module.scss';

export interface GenderActionsProps {
  gender: Gender;
}

// The row's edit and delete. Edit opens the form dialog in place.
export function GenderActions({ gender }: GenderActionsProps) {
  const { t } = useTranslate();
  const editDialog = useOpen();
  const { onDelete, dialog: deleteDialog } = useGenderDelete({ gender });

  return (
    <div className={styles.root}>
      <IconButton
        size="small"
        className={styles.edit}
        aria-label={t('genders-action-edit', { title: gender.title })}
        data-testid="gender-edit"
        onClick={editDialog.onOpen}
      >
        <EditOutlined fontSize="small" />
      </IconButton>
      <IconButton
        size="small"
        className={styles.delete}
        aria-label={t('genders-action-delete', { title: gender.title })}
        data-testid="gender-delete"
        onClick={onDelete}
      >
        <DeleteOutlined fontSize="small" />
      </IconButton>
      {editDialog.isOpen && (
        <GenderFormDialog genderId={gender.id} onClose={editDialog.onClose} />
      )}
      {deleteDialog}
    </div>
  );
}
