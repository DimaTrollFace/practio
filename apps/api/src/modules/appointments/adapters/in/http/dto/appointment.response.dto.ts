import { ApiProperty } from '@nestjs/swagger';
import { AppointmentStatus } from '@practio/appointments';
import { formatTime } from '@practio/dates';
import type { AppointmentView } from '../../../../application/appointment-view';

export class AppointmentPatientResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty({ type: String, nullable: true })
  middleName!: string | null;
}

export class AppointmentResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  patientId!: string;

  @ApiProperty({
    type: AppointmentPatientResponseDto,
    description: 'Enough to show and search the patient by name.',
  })
  patient!: AppointmentPatientResponseDto;

  @ApiProperty({ format: 'uuid' })
  employeeId!: string;

  @ApiProperty({ example: '2026-11-23', description: 'Clinic calendar date.' })
  date!: string;

  @ApiProperty({ example: '10:00', description: 'Clinic wall-clock time.' })
  startTime!: string;

  @ApiProperty({ example: '10:30', description: 'Clinic wall-clock time.' })
  endTime!: string;

  @ApiProperty({ enum: AppointmentStatus, enumName: 'AppointmentStatus' })
  status!: AppointmentStatus;

  @ApiProperty({ type: String, nullable: true })
  reason!: string | null;

  @ApiProperty({ type: String, nullable: true })
  notes!: string | null;

  @ApiProperty({ type: String, nullable: true })
  cancellationReason!: string | null;

  static from(view: AppointmentView): AppointmentResponseDto {
    return {
      id: view.id,
      patientId: view.patientId,
      patient: {
        id: view.patient.id,
        firstName: view.patient.firstName,
        lastName: view.patient.lastName,
        middleName: view.patient.middleName,
      },
      employeeId: view.employeeId,
      date: view.date,
      startTime: formatTime(view.start),
      endTime: formatTime(view.end),
      status: view.status,
      reason: view.reason,
      notes: view.notes,
      cancellationReason: view.cancellationReason,
    };
  }
}
