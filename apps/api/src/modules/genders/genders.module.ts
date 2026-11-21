import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenderOrmEntity } from './gender.orm-entity';
import { GendersController } from './genders.controller';
import { GendersService } from './genders.service';

@Module({
  imports: [TypeOrmModule.forFeature([GenderOrmEntity])],
  controllers: [GendersController],
  providers: [GendersService],
})
export class GendersModule {}
