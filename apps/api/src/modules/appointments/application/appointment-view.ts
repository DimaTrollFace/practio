import { Appointment } from '../domain/entities/appointment';
import { PatientLookup, PatientSummary } from './ports/out/patient-lookup';

// An appointment with its patient's name, so a calendar can show and search it
// without loading every patient.
export interface AppointmentView extends Appointment {
  patient: PatientSummary;
}

// One lookup for all the patients, however many appointments there are.
export async function toViews(
  appointments: readonly Appointment[],
  patients: PatientLookup,
): Promise<AppointmentView[]> {
  if (appointments.length === 0) return [];

  const ids = [...new Set(appointments.map((a) => a.patientId))];
  const summaries = await patients.findSummaries(ids);
  const byId = new Map(summaries.map((summary) => [summary.id, summary]));

  return appointments.map((appointment) => {
    const patient = byId.get(appointment.patientId);
    // The foreign key keeps a patient while they have appointments.
    if (!patient) {
      throw new Error(
        `Appointment ${appointment.id} has no patient ${appointment.patientId}`,
      );
    }

    return { ...appointment, patient };
  });
}
