import { PatientLookup, PatientSummary } from '../ports/out/patient-lookup';

export function buildPatientSummary(id: string): PatientSummary {
  return { id, firstName: 'Ada', lastName: `Lovelace ${id}`, middleName: null };
}

export class FakePatientLookup implements PatientLookup {
  readonly summaryCalls: string[][] = [];
  private readonly patients: PatientSummary[];

  constructor(ids: readonly string[]) {
    this.patients = ids.map(buildPatientSummary);
  }

  async checkIsExisting(patientId: string): Promise<boolean> {
    return this.patients.some((patient) => patient.id === patientId);
  }

  async findSummaries(
    patientIds: readonly string[],
  ): Promise<PatientSummary[]> {
    this.summaryCalls.push([...patientIds]);

    return this.patients.filter((patient) => patientIds.includes(patient.id));
  }
}
