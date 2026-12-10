import { SetMetadata } from '@nestjs/common';

import type { Permission } from '../enums/permission.enum';

export const PERMISSIONS_KEY = 'auth:permissions';

/** Requires the authenticated user to hold all of the given permissions. */
export const Permissions = (...permissions: Permission[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);
