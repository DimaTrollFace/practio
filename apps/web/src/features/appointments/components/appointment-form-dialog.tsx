import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  type DialogProps,
  DialogTitle,
} from '@mui/material';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  AppointmentStatus,
  lastBookableDate,
  TIME_GRID_MINUTES,
} from '@practio/appointments';
import { dayjs } from '@practio/dates';
import { Permission } from '@practio/permissions';
import { skipToken } from '@reduxjs/toolkit/query';
import { useId, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useSourceEmployees } from '@/entities/employee';
import { SelectPatient } from '@/entities/patient';
import { isRtkApiError } from '@/shared/api';
import { useFieldProps } from '@/shared/hooks/use-field-props';
import { useTranslate } from '@/shared/i18n';
import { useCheckPermission } from '@/entities/session';
import { type AppointmentStatusOption } from '@/entities/appointment';
import { DatePicker } from '@/shared/components/date-picker';
import { Input } from '@/shared/components/input';
import { ListResultError } from '@/shared/components/list-result';
import { Loading } from '@/shared/components/loading';
import { Select } from '@/shared/components/select';
import { TimePicker } from '@/shared/components/time-picker';
import {
  useAppointmentQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
} from '../api/appointments-api';
import { useAppointmentStatusOptions } from '../hooks/use-appointment-status-options';
import { useClinicNow } from '../hooks/use-clinic-now';
import { checkIsAppointmentDeletable } from '../utils/appointment-deletable';
import { appointmentSaveErrorKey } from '../utils/appointment-error-message';
import { lockedFormFieldsOf } from '../utils/appointment-locked-fields';
import {
  type AppointmentInput,
  type AppointmentInputContext,
  appointmentInputSchema,
  type AppointmentPrefill,
  toAppointmentBody,
} from '../utils/appointment-input';
import { AppointmentDeleteButton } from './appointment-delete-button';
import styles from './appointment-form-dialog.module.scss';

// Built once: a new resolver each render is wasted work.
const resolver = yupResolver(appointmentInputSchema);

const getStatusIcon = ({ Icon, mainColor }: AppointmentStatusOption) => (
  <Icon fontSize="small" sx={{ color: mainColor }} />
);

export interface AppointmentFormDialogProps {
  /** The appointment to edit, loaded by the dialog; without it the dialog creates one. */
  appointmentId?: string;
  /** Starting values for a new appointment, e.g. the calendar cell clicked. */
  prefill?: AppointmentPrefill;
  onClose: () => void;
}

// Create and edit in one dialog, opened from the calendar. Mount it only while
// open, so each opening starts from fresh values.
export function AppointmentFormDialog({
  appointmentId,
  prefill,
  onClose,
}: AppointmentFormDialogProps) {
  const { t } = useTranslate();
  const getFieldProps = useFieldProps();
  const titleId = useId();
  const checkIsPermitted = useCheckPermission();
  const isWriteAllowed = checkIsPermitted(Permission.CalendarWrite);
  const [createAppointment] = useCreateAppointmentMutation();
  const [updateAppointment] = useUpdateAppointmentMutation();
  const isEdit = appointmentId !== undefined;
  const {
    data: appointment,
    isLoading,
    isError,
    refetch,
  } = useAppointmentQuery(appointmentId ?? skipToken);

  // Read once: a new prefill from the parent must not reset what was typed.
  // The cast fills the rest from the defaults and reads the day as Dayjs; no
  // assert, since an unpicked patient, employee or date stays null.
  const [defaultValues] = useState(() =>
    appointmentInputSchema.cast(prefill ?? {}, { assert: false }),
  );

  // The loaded appointment as form values; undefined until it arrives.
  const loadedValues = useMemo(() => {
    if (!appointment) return undefined;

    // Drops the id, the patient and other fields the form doesn't hold.
    return appointmentInputSchema.cast(appointment, { stripUnknown: true });
  }, [appointment]);

  // The schema checks how far ahead the date is against the clinic's now.
  const now = useClinicNow();
  const validationContext = useMemo(
    (): AppointmentInputContext => ({ now }),
    [now],
  );

  const { control, handleSubmit, formState } = useForm<
    AppointmentInput,
    AppointmentInputContext
  >({
    defaultValues,
    context: validationContext,
    // Fills the form once the appointment loads; a refetch keeps what was typed.
    values: loadedValues,
    resetOptions: { keepDirtyValues: true },
    resolver,
  });
  const { isSubmitting, isDirty } = formState;
  const status = useWatch({ control, name: 'status' });
  // Editing waits for the appointment; a failed load leaves only Cancel.
  const isReady = !isEdit || appointment !== undefined;
  const isErrorShown = isEdit && isError && !appointment;
  const isLocked = isSubmitting || !isReady || !isWriteAllowed;

  // A finished or cancelled appointment keeps some fields as they were.
  const lockedFields = useMemo(
    () => lockedFormFieldsOf(appointment),
    [appointment],
  );
  const isPatientLocked = isLocked || lockedFields.has('patientId');
  const isEmployeeLocked = isLocked || lockedFields.has('employeeId');
  const isDateLocked = isLocked || lockedFields.has('date');
  const isStartLocked = isLocked || lockedFields.has('startTime');
  const isEndLocked = isLocked || lockedFields.has('endTime');
  const isReasonLocked = isLocked || lockedFields.has('reason');

  const isAppointmentDeletable = checkIsAppointmentDeletable(appointment);
  const isDeleteAllowed = isAppointmentDeletable && isWriteAllowed;
  // The appointment the delete button acts on; undefined hides the button.
  const deletableAppointment = isDeleteAllowed ? appointment : undefined;

  const maxDate = useMemo(() => dayjs(lastBookableDate(now.date)), [now.date]);

  const { data: employees, isLoading: isEmployeesLoading } =
    useSourceEmployees();

  const statusOptions = useAppointmentStatusOptions(appointment);
  const isCancelled = status === AppointmentStatus.Cancelled;

  const titleKey = isEdit
    ? 'appointment-edit-title'
    : 'appointment-create-title';
  const savedMessageKey = isEdit
    ? 'appointment-updated'
    : 'appointment-created';
  const closeLabelKey = isWriteAllowed ? 'action-cancel' : 'action-close';
  const submitLabelKey = isEdit ? 'action-save' : 'action-create';
  // Saving an untouched appointment would change nothing.
  const isUnchangedEdit = isEdit && !isDirty;
  const isSubmitDisabled = !isReady || isUnchangedEdit;

  const submit = handleSubmit(async (values) => {
    const body = toAppointmentBody(values);
    const result = isEdit
      ? await updateAppointment({ id: appointmentId, body })
      : await createAppointment(body);

    if (isRtkApiError(result)) {
      toast.error(t(appointmentSaveErrorKey(result.error)));
      return;
    }

    toast.success(t(savedMessageKey));
    onClose();
  });

  // Nothing closes the dialog mid-request, and a stray backdrop click
  // doesn't drop what was typed.
  const handleClose: DialogProps['onClose'] = (_event, reason) => {
    if (isSubmitting) return;
    if (reason === 'backdropClick' && isDirty) return;

    onClose();
  };

  return (
    <Dialog
      open
      maxWidth="sm"
      fullWidth
      onClose={handleClose}
      aria-labelledby={titleId}
      data-testid="appointment-form-dialog"
    >
      <form
        // Leave checks to Yup so the messages stay translated.
        noValidate
        onSubmit={submit}
      >
        <DialogTitle id={titleId}>{t(titleKey)}</DialogTitle>
        <DialogContent className={styles.content}>
          {isErrorShown ? (
            <ListResultError onRetry={refetch} />
          ) : (
            <div className={styles.fields}>
              <Controller
                control={control}
                name="patientId"
                render={(renderProps) => {
                  const { onChange, ...fieldProps } =
                    getFieldProps(renderProps);

                  return (
                    <SelectPatient
                      {...fieldProps}
                      // Autocomplete calls onChange(event, value); the field wants the value.
                      onChange={(_event, value) => onChange(value)}
                      className={styles.wide}
                      readOnly={isPatientLocked}
                      required
                      data-testid="appointment-patient"
                    />
                  );
                }}
              />
              <Controller
                control={control}
                name="employeeId"
                render={(renderProps) => {
                  const { onChange, ...fieldProps } =
                    getFieldProps(renderProps);

                  return (
                    <Select
                      {...fieldProps}
                      onChange={(_event, value) => onChange(value)}
                      options={employees}
                      loading={isEmployeesLoading}
                      className={styles.wide}
                      readOnly={isEmployeeLocked}
                      required
                      data-testid="appointment-employee"
                    />
                  );
                }}
              />
              <Controller
                control={control}
                name="date"
                render={(renderProps) => {
                  const {
                    ref,
                    onChange,
                    placeholder,
                    disabled,
                    ...fieldProps
                  } = getFieldProps(renderProps);

                  return (
                    <div className={styles.wide}>
                      <DatePicker
                        {...fieldProps}
                        // The picker passes (value, context); the field wants the value.
                        onChange={(value) => onChange(value)}
                        // RHF focuses the first invalid field through this ref.
                        inputRef={ref}
                        disabled={disabled}
                        readOnly={isDateLocked}
                        maxDate={maxDate}
                        required
                        data-testid="appointment-date"
                      />
                    </div>
                  );
                }}
              />
              <Controller
                control={control}
                name="startTime"
                render={(renderProps) => {
                  const { ref, placeholder, ...fieldProps } =
                    getFieldProps(renderProps);

                  return (
                    <TimePicker
                      {...fieldProps}
                      inputRef={ref}
                      required
                      readOnly={isStartLocked}
                      minutesStep={TIME_GRID_MINUTES}
                      data-testid="appointment-start-time"
                    />
                  );
                }}
              />
              <Controller
                control={control}
                name="endTime"
                render={(renderProps) => {
                  const { ref, placeholder, ...fieldProps } =
                    getFieldProps(renderProps);

                  return (
                    <TimePicker
                      {...fieldProps}
                      inputRef={ref}
                      required
                      readOnly={isEndLocked}
                      minutesStep={TIME_GRID_MINUTES}
                      data-testid="appointment-end-time"
                    />
                  );
                }}
              />
              <Controller
                control={control}
                name="status"
                render={(renderProps) => {
                  const { onChange, ...fieldProps } =
                    getFieldProps(renderProps);

                  return (
                    <Select<AppointmentStatusOption, AppointmentStatus>
                      {...fieldProps}
                      onChange={(_event, value) => onChange(value)}
                      options={statusOptions}
                      getOptionIcon={getStatusIcon}
                      className={styles.wide}
                      readOnly={isLocked}
                      required
                      data-testid="appointment-status"
                    />
                  );
                }}
              />
              {isCancelled && (
                <Controller
                  control={control}
                  name="cancellationReason"
                  render={(renderProps) => (
                    <Input
                      {...getFieldProps(renderProps)}
                      className={styles.wide}
                      readOnly={isLocked}
                      autoComplete="off"
                      required
                      data-testid="appointment-cancellation-reason"
                    />
                  )}
                />
              )}
              <Controller
                control={control}
                name="reason"
                render={(renderProps) => (
                  <Input
                    {...getFieldProps(renderProps)}
                    className={styles.wide}
                    readOnly={isReasonLocked}
                    autoComplete="off"
                    data-testid="appointment-reason"
                  />
                )}
              />
              <Controller
                control={control}
                name="notes"
                render={(renderProps) => (
                  <Input
                    {...getFieldProps(renderProps)}
                    // The shared notes placeholder is about patients.
                    placeholder={t('appointment-notes-placeholder')}
                    className={styles.wide}
                    readOnly={isLocked}
                    multiline
                    minRows={3}
                    data-testid="appointment-notes"
                  />
                )}
              />
            </div>
          )}
          {isLoading && <Loading data-testid="appointment-form-loading" />}
        </DialogContent>
        <DialogActions>
          {deletableAppointment && (
            <AppointmentDeleteButton
              appointment={deletableAppointment}
              // The appointment is gone, so its edit dialog closes too.
              onDeleted={onClose}
              disabled={isSubmitting}
            />
          )}
          <Button
            onClick={onClose}
            disabled={isSubmitting}
            data-testid="appointment-form-cancel"
          >
            {t(closeLabelKey)}
          </Button>
          {isWriteAllowed && (
            <Button
              type="submit"
              variant="contained"
              loading={isSubmitting}
              disabled={isSubmitDisabled}
              data-testid="appointment-form-submit"
            >
              {t(submitLabelKey)}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  );
}
