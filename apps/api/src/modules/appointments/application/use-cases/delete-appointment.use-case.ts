import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { AppointmentRepository } from '../ports/out/appointment.repository';

// A hard delete, for bookings made by mistake. Cancelling is a status.
export class DeleteAppointmentUseCase {
  constructor(private readonly appointments: AppointmentRepository) {}

  async execute(id: string): Promise<void> {
    const isDeleted = await this.appointments.delete(id);
    if (!isDeleted) throw new AppointmentNotFoundError();
  }
}
