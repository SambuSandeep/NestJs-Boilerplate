import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { configModuleOptions } from '@config/config.options';
import { DatabaseModule } from '@database/database.module';
import { AuthModule } from '@modules/auth/auth.module';
import { UsersModule } from '@modules/users/users.module';

@Module({
  imports: [ConfigModule.forRoot(configModuleOptions), DatabaseModule, UsersModule, AuthModule],
})
export class AppModule {}
