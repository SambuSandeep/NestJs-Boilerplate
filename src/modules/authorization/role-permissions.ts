import { Permission } from '@common/enums/permission.enum';
import { Role } from '@common/enums/role.enum';

/**
 * Single source of truth for role -> permission grants. Extend here (or replace
 * PermissionsService with a database-backed implementation) as permissions grow.
 */
export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  [Role.ADMIN]: Object.values(Permission),
  [Role.MANAGER]: [Permission.USERS_READ, Permission.USERS_UPDATE],
  [Role.USER]: [],
};
