import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserOrmEntity } from './user.orm-entity';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserOrmEntity])],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
