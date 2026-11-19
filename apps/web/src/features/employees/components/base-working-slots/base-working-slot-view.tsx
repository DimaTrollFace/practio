import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import { IconButton, Typography } from '@mui/material';
import { type KeyboardEvent, useMemo, useState } from 'react';
import { useFormatDate, useTranslate } from '@/shared/i18n';
import {
  DialogConfirm,
  MenuButton,
  type MenuButtonItem,
  useOpen,
} from '@/shared/ui';
import type { WorkingSlot } from './types';
import { BaseWorkingSlotCardContainer } from './base-working-slot-card-container';
import styles from './base-working-slot-view.module.scss';

export interface BaseWorkingSlotViewProps {
  slot: WorkingSlot;
  /**
   * Runs after the user confirms the delete. Return a promise to keep the
   * dialog open, with a progress bar, until it settles.
   */
  onDelete: () => void | Promise<void>;
  onEdit: () => void;
  disabled: boolean;
}

export const BaseWorkingSlotView = (props: BaseWorkingSlotViewProps) => {
  const { t } = useTranslate();
  const formatDate = useFormatDate();
  const { slot, disabled, onDelete, onEdit } = props;
  const { start, end } = slot;
  const time = `${formatDate(start, 'HH:mm')} - ${formatDate(end, 'HH:mm')}`;

  const edit = () => {
    if (!disabled) onEdit();
  };

  // A div rather than a button: it holds two text blocks and sits next to the
  // actions button. Enter and Space edit, as on a native button.
  const handleContentKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    edit();
  };

  const confirm = useOpen();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteAgree = async () => {
    setIsDeleting(true);
    try {
      await onDelete();
    } finally {
      setIsDeleting(false);
      confirm.onClose();
    }
  };

  const items = useMemo((): MenuButtonItem[] => {
    return [
      {
        label: (
          <Typography variant="body2" className={styles.item}>
            <EditNoteRoundedIcon fontSize={'small'} />
            {t('action-edit')}
          </Typography>
        ),
        onClick: onEdit,
        'data-testid': 'base-working-slot-edit',
      },
      {
        label: (
          <Typography variant="body2" color="error" className={styles.item}>
            <DeleteForeverRoundedIcon fontSize={'small'} />
            {t('action-delete')}
          </Typography>
        ),
        onClick: confirm.onOpen,
        'data-testid': 'base-working-slot-delete',
      },
    ];
  }, [confirm.onOpen, onEdit, t]);

  return (
    <BaseWorkingSlotCardContainer
      className={styles.root}
      data-testid="base-working-slot"
    >
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        className={styles.content}
        data-testid="base-working-slot-content"
        onDoubleClick={edit}
        onKeyDown={handleContentKeyDown}
      >
        <Typography variant="body2" component={'div'}>
          {slot.title}
        </Typography>
        <Typography variant="body2" component={'div'}>
          {time}
        </Typography>
      </div>
      <MenuButton items={items}>
        {(trigger) => (
          <IconButton
            {...trigger}
            data-testid="base-working-slot-actions"
            aria-label={t('employee-schedule-slot-actions', {
              title: slot.title,
              time,
            })}
            size="small"
            className={styles.controls}
            disabled={disabled}
          >
            <MoreHorizRoundedIcon className={styles.controlsIcon} />
          </IconButton>
        )}
      </MenuButton>
      {confirm.isOpen && (
        <DialogConfirm
          title={t('employee-schedule-slot-delete-title')}
          isLoading={isDeleting}
          onAgree={handleDeleteAgree}
          onDecline={confirm.onClose}
          ButtonAgreeProps={{ color: 'error', children: t('action-delete') }}
        >
          {t('employee-schedule-slot-delete-message', {
            title: slot.title,
            time,
          })}
        </DialogConfirm>
      )}
    </BaseWorkingSlotCardContainer>
  );
};
