import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import type { AppointmentPrefill } from '../../../utils/appointment-input';
import { AppointmentFormDialog } from '../../appointment-form-dialog';

/** What the calendar's cells and cards need beyond their render props. */
export interface AppointmentsCalendarContextValue {
  /** The user may create, move, resize and delete appointments. */
  canWrite: boolean;
  /** Opens the dialog of an existing appointment. */
  openAppointment: (appointmentId: string) => void;
  /** Opens the dialog of a new appointment, filled from `prefill`. */
  createAppointment: (prefill: AppointmentPrefill) => void;
}

/** What the appointment dialog opens with: an appointment, or a new one's prefill. */
type DialogState = { appointmentId?: string; prefill?: AppointmentPrefill };

const AppointmentsCalendarContext =
  createContext<AppointmentsCalendarContextValue | null>(null);

export interface AppointmentsCalendarProviderProps {
  canWrite: boolean;
  children: ReactNode;
}

/**
 * Owns the calendar's one appointment dialog and lets the cells and cards
 * open it, so the render functions stay module constants.
 */
export function AppointmentsCalendarProvider({
  canWrite,
  children,
}: AppointmentsCalendarProviderProps) {
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const openAppointment = useCallback(
    (appointmentId: string) => setDialog({ appointmentId }),
    [],
  );
  const createAppointment = useCallback(
    (prefill: AppointmentPrefill) => setDialog({ prefill }),
    [],
  );
  const handleClose = useCallback(() => setDialog(null), []);

  const value = useMemo(
    (): AppointmentsCalendarContextValue => ({
      canWrite,
      openAppointment,
      createAppointment,
    }),
    [canWrite, openAppointment, createAppointment],
  );

  return (
    <AppointmentsCalendarContext.Provider value={value}>
      {children}
      {dialog && <AppointmentFormDialog {...dialog} onClose={handleClose} />}
    </AppointmentsCalendarContext.Provider>
  );
}

/** The surrounding calendar's actions. @throws Error outside `AppointmentsCalendarProvider`. */
export function useAppointmentsCalendar(): AppointmentsCalendarContextValue {
  const context = useContext(AppointmentsCalendarContext);

  if (!context) {
    throw new Error(
      'useAppointmentsCalendar must be used within an AppointmentsCalendarProvider',
    );
  }

  return context;
}
