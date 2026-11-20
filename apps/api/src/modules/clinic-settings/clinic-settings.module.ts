import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClinicSettingsController } from './clinic-settings.controller';
import { ClinicSettingsOrmEntity } from './clinic-settings.orm-entity';
import { ClinicSettingsService } from './clinic-settings.service';

@Module({
  imports: [TypeOrmModule.forFeature([ClinicSettingsOrmEntity])],
  controllers: [ClinicSettingsController],
  providers: [ClinicSettingsService],
  exports: [ClinicSettingsService],
})
export class ClinicSettingsModule {}
