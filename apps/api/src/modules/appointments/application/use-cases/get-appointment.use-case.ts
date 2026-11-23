import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { AppointmentView, toViews } from '../appointment-view';
import { AppointmentRepository } from '../ports/out/appointment.repository';
import { PatientLookup } from '../ports/out/patient-lookup';

export class GetAppointmentUseCase {
  constructor(
    private readonly appointments: AppointmentRepository,
    private readonly patients: PatientLookup,
  ) {}

  async execute(id: string): Promise<AppointmentView> {
    const appointment = await this.appointments.findById(id);
    if (!appointment) throw new AppointmentNotFoundError();

    const [view] = await toViews([appointment], this.patients);

    return view;
  }
}
