import { Injectable } from '@nestjs/common';

import type { Permission } from '@common/enums/permission.enum';
import type { Role } from '@common/enums/role.enum';

import { ROLE_PERMISSIONS } from './role-permissions';

@Injectable()
export class PermissionsService {
  private readonly grants: ReadonlyMap<Role, ReadonlySet<Permission>> = new Map(
    Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => [
      role as Role,
      new Set(permissions),
    ]),
  );

  getPermissions(role: Role): ReadonlySet<Permission> {
    return this.grants.get(role) ?? new Set();
  }

  hasAllPermissions(role: Role, required: readonly Permission[]): boolean {
    const granted = this.getPermissions(role);
    return required.every((permission) => granted.has(permission));
  }
}
