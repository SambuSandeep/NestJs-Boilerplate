import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { configModuleOptions } from '@config/config.options';
import { DatabaseModule } from '@database/database.module';

@Module({
  imports: [ConfigModule.forRoot(configModuleOptions), DatabaseModule],
})
export class AppModule {}
