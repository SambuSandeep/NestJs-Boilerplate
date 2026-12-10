import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { IS_PUBLIC_KEY } from '@common/decorators/public.decorator';
import { Permission } from '@common/enums/permission.enum';
import { Role } from '@common/enums/role.enum';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '@modules/authorization/guards/permissions.guard';
import { RolesGuard } from '@modules/authorization/guards/roles.guard';
import { PermissionsService } from '@modules/authorization/permissions.service';
import { createHttpExecutionContext } from '@test/utils/execution-context';

function buildUser(role: Role): AuthenticatedUser {
  return { id: 'user-1', email: 'user@example.com', name: 'User', role };
}

describe('authorization guards', () => {
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
  });

  function mockMetadata(value: unknown): void {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(value);
  }

  describe('RolesGuard', () => {
    it('allows routes without role requirements', () => {
      mockMetadata(undefined);

      expect(new RolesGuard(reflector).canActivate(createHttpExecutionContext())).toBe(true);
    });

    it('allows users with one of the required roles', () => {
      mockMetadata([Role.ADMIN, Role.MANAGER]);
      const context = createHttpExecutionContext(buildUser(Role.MANAGER));

      expect(new RolesGuard(reflector).canActivate(context)).toBe(true);
    });

    it('forbids users without a required role', () => {
      mockMetadata([Role.ADMIN]);
      const context = createHttpExecutionContext(buildUser(Role.USER));

      expect(() => new RolesGuard(reflector).canActivate(context)).toThrow(ForbiddenException);
    });

    it('rejects unauthenticated requests on protected routes', () => {
      mockMetadata([Role.ADMIN]);

      expect(() => new RolesGuard(reflector).canActivate(createHttpExecutionContext())).toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('PermissionsGuard', () => {
    const permissions = new PermissionsService();

    it('allows when the role grants every required permission', () => {
      mockMetadata([Permission.USERS_READ, Permission.USERS_UPDATE]);
      const context = createHttpExecutionContext(buildUser(Role.MANAGER));

      expect(new PermissionsGuard(reflector, permissions).canActivate(context)).toBe(true);
    });

    it('forbids when any required permission is missing', () => {
      mockMetadata([Permission.USERS_READ, Permission.USERS_DELETE]);
      const context = createHttpExecutionContext(buildUser(Role.MANAGER));

      expect(() => new PermissionsGuard(reflector, permissions).canActivate(context)).toThrow(
        ForbiddenException,
      );
    });

    it('grants administrators every permission', () => {
      mockMetadata(Object.values(Permission));
      const context = createHttpExecutionContext(buildUser(Role.ADMIN));

      expect(new PermissionsGuard(reflector, permissions).canActivate(context)).toBe(true);
    });
  });

  describe('PermissionsService', () => {
    it('grants regular users no administrative permissions', () => {
      expect(new PermissionsService().getPermissions(Role.USER).size).toBe(0);
    });
  });

  describe('JwtAuthGuard', () => {
    it('skips authentication for @Public() routes', async () => {
      const spy = jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);

      await expect(
        Promise.resolve(new JwtAuthGuard(reflector).canActivate(createHttpExecutionContext())),
      ).resolves.toBe(true);
      expect(spy).toHaveBeenCalledWith(IS_PUBLIC_KEY, expect.any(Array));
    });

    it('converts missing users into a generic 401', () => {
      const guard = new JwtAuthGuard(reflector);

      expect(() => guard.handleRequest(null, false)).toThrow(UnauthorizedException);
      expect(() => guard.handleRequest(new Error('jwt expired'), false)).toThrow(
        'Authentication required',
      );
    });
  });
});
