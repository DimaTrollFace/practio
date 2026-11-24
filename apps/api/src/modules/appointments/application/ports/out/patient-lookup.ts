export const PATIENT_LOOKUP = Symbol('PATIENT_LOOKUP');

// What an appointment shows about its patient: enough to name and search them.
export interface PatientSummary {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
}

export interface PatientLookup {
  checkIsExisting(patientId: string): Promise<boolean>;
  /** The patients that exist among the ids, in no particular order. */
  findSummaries(patientIds: readonly string[]): Promise<PatientSummary[]>;
}
