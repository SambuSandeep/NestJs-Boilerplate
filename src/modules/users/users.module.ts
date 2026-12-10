import { Module } from '@nestjs/common';

import { SecurityModule } from '@common/security/security.module';
import { DatabaseModule } from '@database/database.module';

import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

@Module({
  imports: [DatabaseModule, SecurityModule],
  providers: [UsersRepository, UsersService],
  exports: [UsersService],
})
export class UsersModule {}
