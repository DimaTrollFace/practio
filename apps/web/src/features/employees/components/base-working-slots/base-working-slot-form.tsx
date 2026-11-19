import { Stack } from '@mui/material';
import type { ReactNode } from 'react';
import {
  BaseWorkingSlotButtonCancel,
  BaseWorkingSlotButtonCreate,
} from './base-working-slot-buttons';
import { BaseWorkingSlotCardContainer } from './base-working-slot-card-container';
import { BaseWorkingSlotGeneralError } from './base-working-slot-general-error';

export interface BaseWorkingSlotFormProps {
  isLoading: boolean;
  /** The slot's fields; render them inside the react-hook-form provider. */
  children: ReactNode;
  onClose: () => void;
  onSubmit: () => void;
  /** Defaults to "Create"; pass e.g. `t('action-save')` when editing. */
  submitLabel?: ReactNode;
}

/** The card for creating or editing a working slot: errors, fields, actions. */
export const BaseWorkingSlotForm = ({
  isLoading,
  children,
  onClose,
  onSubmit,
  submitLabel,
}: BaseWorkingSlotFormProps) => {
  return (
    <BaseWorkingSlotCardContainer
      highlighted
      data-testid="base-working-slot-form"
    >
      <BaseWorkingSlotGeneralError />
      {children}
      <Stack direction="row" spacing={0.2}>
        <BaseWorkingSlotButtonCancel
          data-testid="base-working-slot-form-cancel"
          disabled={isLoading}
          onClick={onClose}
        />
        <BaseWorkingSlotButtonCreate
          data-testid="base-working-slot-form-submit"
          disabled={isLoading}
          onClick={onSubmit}
        >
          {submitLabel}
        </BaseWorkingSlotButtonCreate>
      </Stack>
    </BaseWorkingSlotCardContainer>
  );
};
