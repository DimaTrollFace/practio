import { Injectable } from '@nestjs/common';
import { PatientsService } from '../../../../patients/patients.service';
import {
  PatientLookup,
  PatientSummary,
} from '../../../application/ports/out/patient-lookup';

@Injectable()
export class PatientsModulePatientLookup implements PatientLookup {
  constructor(private readonly patientsService: PatientsService) {}

  async checkIsExisting(patientId: string): Promise<boolean> {
    const patient = await this.patientsService.findById(patientId);

    return patient !== null;
  }

  async findSummaries(
    patientIds: readonly string[],
  ): Promise<PatientSummary[]> {
    const patients = await this.patientsService.findByIds(patientIds);

    return patients.map(({ id, firstName, lastName, middleName }) => ({
      id,
      firstName,
      lastName,
      middleName,
    }));
  }
}
