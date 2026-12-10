import type { ExecutionContext } from '@nestjs/common';
import { createParamDecorator } from '@nestjs/common';
import type { Request } from 'express';

import type { SessionContext } from '../interfaces/jwt-payload.interface';

/** Client metadata stored alongside refresh tokens to help users audit their sessions. */
export const Session = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionContext => {
    const request = context.switchToHttp().getRequest<Request>();
    return { userAgent: request.get('user-agent'), ipAddress: request.ip };
  },
);
