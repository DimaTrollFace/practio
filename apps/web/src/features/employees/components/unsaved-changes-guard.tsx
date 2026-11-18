import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { useCallback } from 'react';
import { type BlockerFunction, useBlocker } from 'react-router';
import { useTranslate } from '@/shared/i18n';

/**
 * Router state for a navigation the guard must let through, such as the
 * redirect after a save. It doesn't depend on the form having re-rendered as
 * clean before the navigation starts.
 */
export const LEAVE_WITHOUT_ASKING = { leaveWithoutAsking: true } as const;

function isLeaveWithoutAsking(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    'leaveWithoutAsking' in state &&
    state.leaveWithoutAsking === true
  );
}

export interface UnsavedChangesGuardProps {
  /** Ask before leaving while this is true. */
  when: boolean;
}

// Asks before an in-app navigation drops unsaved changes.
export function UnsavedChangesGuard({ when }: UnsavedChangesGuardProps) {
  const { t } = useTranslate();

  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      when &&
      currentLocation.pathname !== nextLocation.pathname &&
      !isLeaveWithoutAsking(nextLocation.state),
    [when],
  );
  const blocker = useBlocker(shouldBlock);

  return (
    <Dialog
      open={blocker.state === 'blocked'}
      onClose={() => blocker.reset?.()}
      data-testid="unsaved-changes-dialog"
    >
      <DialogTitle>{t('unsaved-changes-title')}</DialogTitle>
      <DialogContent>
        <DialogContentText>{t('unsaved-changes-text')}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button
          onClick={() => blocker.reset?.()}
          data-testid="unsaved-changes-stay"
        >
          {t('unsaved-changes-stay')}
        </Button>
        <Button
          color="error"
          variant="contained"
          onClick={() => blocker.proceed?.()}
          data-testid="unsaved-changes-leave"
        >
          {t('unsaved-changes-leave')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
