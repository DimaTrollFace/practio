import { AppointmentOrmEntity } from '../modules/appointments/adapters/out/persistence/appointment.orm-entity';
import { PasswordResetTokenOrmEntity } from '../modules/auth/adapters/out/persistence/password-reset-token.orm-entity';
import { RefreshSessionOrmEntity } from '../modules/auth/adapters/out/persistence/refresh-session.orm-entity';
import { ClinicSettingsOrmEntity } from '../modules/clinic-settings/clinic-settings.orm-entity';
import { GenderOrmEntity } from '../modules/genders/gender.orm-entity';
import { PatientOrmEntity } from '../modules/patients/patient.orm-entity';
import { WorkingSlotOverrideOrmEntity } from '../modules/schedules/adapters/out/persistence/working-slot-override.orm-entity';
import { WorkingSlotOrmEntity } from '../modules/schedules/adapters/out/persistence/working-slot.orm-entity';
import { UserOrmEntity } from '../modules/users/user.orm-entity';

// Every table the API owns. The app, the migration CLI and the seed all read
// this list, so a migration is generated from exactly what the app maps.
export const ENTITIES = [
  UserOrmEntity,
  RefreshSessionOrmEntity,
  PasswordResetTokenOrmEntity,
  ClinicSettingsOrmEntity,
  GenderOrmEntity,
  PatientOrmEntity,
  WorkingSlotOrmEntity,
  WorkingSlotOverrideOrmEntity,
  AppointmentOrmEntity,
];
