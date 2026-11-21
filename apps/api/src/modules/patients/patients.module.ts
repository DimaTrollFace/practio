import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClinicSettingsModule } from '../clinic-settings/clinic-settings.module';
import { PatientOrmEntity } from './patient.orm-entity';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';

@Module({
  imports: [TypeOrmModule.forFeature([PatientOrmEntity]), ClinicSettingsModule],
  controllers: [PatientsController],
  providers: [PatientsService],
})
export class PatientsModule {}
