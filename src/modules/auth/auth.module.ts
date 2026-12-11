import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { SecurityModule } from '@common/security/security.module';
import { DatabaseModule } from '@database/database.module';
import { AuthorizationModule } from '@modules/authorization/authorization.module';
import { PermissionsGuard } from '@modules/authorization/guards/permissions.guard';
import { RolesGuard } from '@modules/authorization/guards/roles.guard';
import { UsersModule } from '@modules/users/users.module';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthV2Controller } from './auth-v2.controller';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PasswordResetTokensRepository } from './repositories/password-reset-tokens.repository';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository';
import { AuthNotificationService } from './services/auth-notification.service';
import { TokenService } from './services/token.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    DatabaseModule,
    SecurityModule,
    UsersModule,
    AuthorizationModule,
    PassportModule,
    // Secrets are passed per sign/verify call because access and refresh tokens use different keys.
    JwtModule.register({}),
  ],
  controllers: [AuthController, AuthV2Controller],
  providers: [
    AuthService,
    TokenService,
    AuthNotificationService,
    RefreshTokensRepository,
    PasswordResetTokensRepository,
    JwtStrategy,
    // Global guards run in registration order: authenticate first, then authorize.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AuthModule {}
