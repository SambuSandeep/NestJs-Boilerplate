import { SetMetadata } from '@nestjs/common';

import type { Role } from '../enums/role.enum';

export const ROLES_KEY = 'auth:roles';

/** Restricts a route or controller to users having any of the given roles. */
export const Roles = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
