import { TransactionRunner } from '../../../../shared/transaction-runner';
import { assertDeletable } from '../../domain/entities/appointment';
import { AppointmentNotFoundError } from '../../domain/errors/appointment-not-found.error';
import { AppointmentRepository } from '../ports/out/appointment.repository';

export interface DeleteAppointmentDeps {
  appointments: AppointmentRepository;
  transactions: TransactionRunner;
}

// A hard delete, for bookings made by mistake: only a scheduled or confirmed
// appointment. The others are history; cancelling is a status.
export class DeleteAppointmentUseCase {
  constructor(private readonly deps: DeleteAppointmentDeps) {}

  async execute(id: string): Promise<void> {
    const { appointments, transactions } = this.deps;

    await transactions.run(async () => {
      // Locked first, so a status change cannot land between the check and
      // the delete (e.g. a visit completed while it is deleted).
      const current = await appointments.findByIdForUpdate(id);
      if (!current) throw new AppointmentNotFoundError();

      assertDeletable(current);

      const isDeleted = await appointments.delete(id);
      if (!isDeleted) throw new AppointmentNotFoundError();
    });
  }
}
