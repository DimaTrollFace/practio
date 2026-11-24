export const APPOINTMENT_BOOKING_LOCK = Symbol('APPOINTMENT_BOOKING_LOCK');

export interface BookingLockKeys {
  employeeIds: readonly string[];
  patientIds: readonly string[];
}

export interface AppointmentBookingLock {
  // Call first inside TransactionRunner.run. Waits until no other transaction
  // is booking these employees or patients; released on commit or rollback.
  lock(keys: BookingLockKeys): Promise<void>;
}
