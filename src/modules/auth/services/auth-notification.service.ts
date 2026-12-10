import { Inject, Injectable, Logger } from '@nestjs/common';

import { type AppConfig, appConfig } from '@config/app.config';
import type { UserRecord } from '@database/schema';

/**
 * Delivery point for auth-related notifications. Email delivery is wired in with the email
 * infrastructure; until then, development logs the reset token so the flow can be exercised.
 */
@Injectable()
export class AuthNotificationService {
  private readonly logger = new Logger(AuthNotificationService.name);

  constructor(@Inject(appConfig.KEY) private readonly app: AppConfig) {}

  sendPasswordReset(user: Pick<UserRecord, 'id' | 'email'>, token: string, expiresAt: Date): void {
    if (this.app.env === 'development') {
      this.logger.warn(
        `Email delivery not configured. Password reset token for user ${user.id} (expires ${expiresAt.toISOString()}): ${token}`,
      );
      return;
    }

    this.logger.warn(
      `Email delivery not configured; password reset email for user ${user.id} was not sent`,
    );
  }
}
