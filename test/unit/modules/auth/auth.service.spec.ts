import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';

import type { PasswordHasherService } from '@common/security/password-hasher.service';
import { hashToken } from '@common/security/token-hash.util';
import type { AuthConfig } from '@config/auth.config';
import type { DatabaseService } from '@database/database.service';
import type { RefreshTokenRecord } from '@database/schema';
import { AuthService } from '@modules/auth/auth.service';
import type { TokenPairDto } from '@modules/auth/dto/token-pair.dto';
import type { PasswordResetTokensRepository } from '@modules/auth/repositories/password-reset-tokens.repository';
import type { RefreshTokensRepository } from '@modules/auth/repositories/refresh-tokens.repository';
import type { AuthNotificationService } from '@modules/auth/services/auth-notification.service';
import type { TokenService } from '@modules/auth/services/token.service';
import type { UsersService } from '@modules/users/users.service';
import { buildUserRecord } from '@test/utils/factories';

const RAW_REFRESH_TOKEN = 'header.payload.signature';
const SESSION = { userAgent: 'jest', ipAddress: '127.0.0.1' };
const TOKENS: TokenPairDto = {
  accessToken: 'access',
  refreshToken: 'refresh',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshExpiresIn: 604800,
};

describe('AuthService', () => {
  const user = buildUserRecord();
  const tx = { tx: true };

  let usersService: jest.Mocked<
    Pick<UsersService, 'create' | 'findByEmail' | 'findById' | 'getById' | 'updatePassword'>
  >;
  let passwordHasher: jest.Mocked<Pick<PasswordHasherService, 'hash' | 'verify' | 'needsRehash'>>;
  let tokenService: jest.Mocked<Pick<TokenService, 'issueTokenPair' | 'verifyRefreshToken'>>;
  let refreshTokens: jest.Mocked<
    Pick<
      RefreshTokensRepository,
      'findById' | 'revokeIfActive' | 'revokeFamily' | 'revokeAllForUser'
    >
  >;
  let resetTokens: jest.Mocked<
    Pick<PasswordResetTokensRepository, 'invalidateForUser' | 'create' | 'consume'>
  >;
  let notifications: jest.Mocked<Pick<AuthNotificationService, 'sendPasswordReset'>>;
  let service: AuthService;

  function buildRefreshRecord(overrides: Partial<RefreshTokenRecord> = {}): RefreshTokenRecord {
    return {
      id: 'token-id',
      userId: user.id,
      familyId: 'family-id',
      tokenHash: hashToken(RAW_REFRESH_TOKEN),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      replacedById: null,
      userAgent: null,
      ipAddress: null,
      createdAt: new Date(),
      ...overrides,
    };
  }

  beforeEach(() => {
    usersService = {
      create: jest.fn().mockResolvedValue(user),
      findByEmail: jest.fn().mockResolvedValue(user),
      findById: jest.fn().mockResolvedValue(user),
      getById: jest.fn().mockResolvedValue(user),
      updatePassword: jest.fn().mockResolvedValue(undefined),
    };
    passwordHasher = {
      hash: jest.fn().mockResolvedValue('dummy-hash'),
      verify: jest.fn().mockResolvedValue(true),
      needsRehash: jest.fn().mockReturnValue(false),
    };
    tokenService = {
      issueTokenPair: jest.fn().mockResolvedValue(TOKENS),
      verifyRefreshToken: jest
        .fn()
        .mockResolvedValue({ sub: user.id, jti: 'token-id', fid: 'family-id' }),
    };
    refreshTokens = {
      findById: jest.fn().mockResolvedValue(buildRefreshRecord()),
      revokeIfActive: jest.fn().mockResolvedValue(true),
      revokeFamily: jest.fn().mockResolvedValue(1),
      revokeAllForUser: jest.fn().mockResolvedValue(1),
    };
    resetTokens = {
      invalidateForUser: jest.fn().mockResolvedValue(undefined),
      create: jest.fn().mockResolvedValue(undefined),
      consume: jest.fn().mockResolvedValue(user.id),
    };
    notifications = { sendPasswordReset: jest.fn() };
    const database = {
      transaction: jest.fn((callback: (executor: unknown) => Promise<unknown>) => callback(tx)),
    };
    const config = { passwordResetTtlSeconds: 3600 } as AuthConfig;

    service = new AuthService(
      usersService as unknown as UsersService,
      passwordHasher,
      tokenService as unknown as TokenService,
      refreshTokens as unknown as RefreshTokensRepository,
      resetTokens as unknown as PasswordResetTokensRepository,
      notifications as unknown as AuthNotificationService,
      database as unknown as DatabaseService,
      config,
    );
  });

  describe('register', () => {
    it('creates the user, issues tokens and never exposes the password hash', async () => {
      const result = await service.register(
        { name: 'Jane', email: 'jane@example.com', password: 'Passw0rd!' },
        SESSION,
      );

      expect(usersService.create).toHaveBeenCalledWith({
        name: 'Jane',
        email: 'jane@example.com',
        password: 'Passw0rd!',
      });
      expect(tokenService.issueTokenPair).toHaveBeenCalledWith(user.id, SESSION);
      expect(result.tokens).toBe(TOKENS);
      expect(result.user).not.toHaveProperty('passwordHash');
    });
  });

  describe('login', () => {
    const credentials = { email: user.email, password: 'Passw0rd!' };

    it('returns tokens for valid credentials', async () => {
      const result = await service.login(credentials, SESSION);

      expect(passwordHasher.verify).toHaveBeenCalledWith(user.passwordHash, 'Passw0rd!');
      expect(result.tokens).toBe(TOKENS);
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('still verifies a dummy hash when the email is unknown', async () => {
      usersService.findByEmail.mockResolvedValue(undefined);

      await expect(service.login(credentials, SESSION)).rejects.toThrow(UnauthorizedException);
      expect(passwordHasher.verify).toHaveBeenCalledWith('dummy-hash', 'Passw0rd!');
      expect(tokenService.issueTokenPair).not.toHaveBeenCalled();
    });

    it('rejects a wrong password with the same generic error', async () => {
      passwordHasher.verify.mockResolvedValue(false);

      await expect(service.login(credentials, SESSION)).rejects.toThrow(
        'Invalid email or password',
      );
    });

    it('rejects disabled accounts', async () => {
      usersService.findByEmail.mockResolvedValue(buildUserRecord({ isActive: false }));

      await expect(service.login(credentials, SESSION)).rejects.toThrow(ForbiddenException);
    });

    it('rehashes passwords created with outdated parameters', async () => {
      passwordHasher.needsRehash.mockReturnValue(true);

      await service.login(credentials, SESSION);

      expect(usersService.updatePassword).toHaveBeenCalledWith(user.id, 'Passw0rd!');
    });
  });

  describe('refresh', () => {
    it('rotates the token within the same family inside a transaction', async () => {
      const result = await service.refresh(RAW_REFRESH_TOKEN, SESSION);

      const [revokedId, replacedById, executor] = refreshTokens.revokeIfActive.mock.calls[0] ?? [];
      expect(revokedId).toBe('token-id');
      expect(executor).toBe(tx);
      expect(tokenService.issueTokenPair).toHaveBeenCalledWith(user.id, SESSION, {
        familyId: 'family-id',
        tokenId: replacedById,
        executor: tx,
      });
      expect(result).toBe(TOKENS);
    });

    it('revokes the whole family when a used token is presented again', async () => {
      refreshTokens.findById.mockResolvedValue(buildRefreshRecord({ revokedAt: new Date() }));

      await expect(service.refresh(RAW_REFRESH_TOKEN, SESSION)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(refreshTokens.revokeFamily).toHaveBeenCalledWith('family-id');
      expect(tokenService.issueTokenPair).not.toHaveBeenCalled();
    });

    it('treats a lost rotation race as reuse', async () => {
      refreshTokens.revokeIfActive.mockResolvedValue(false);

      await expect(service.refresh(RAW_REFRESH_TOKEN, SESSION)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(refreshTokens.revokeFamily).toHaveBeenCalledWith('family-id');
      expect(tokenService.issueTokenPair).not.toHaveBeenCalled();
    });

    it('rejects tokens whose hash does not match the stored record', async () => {
      refreshTokens.findById.mockResolvedValue(
        buildRefreshRecord({ tokenHash: hashToken('other') }),
      );

      await expect(service.refresh(RAW_REFRESH_TOKEN, SESSION)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(refreshTokens.revokeIfActive).not.toHaveBeenCalled();
    });

    it('rejects expired token records', async () => {
      refreshTokens.findById.mockResolvedValue(
        buildRefreshRecord({ expiresAt: new Date(Date.now() - 1000) }),
      );

      await expect(service.refresh(RAW_REFRESH_TOKEN, SESSION)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('revokes the session of users that have been disabled', async () => {
      usersService.findById.mockResolvedValue(buildUserRecord({ isActive: false }));

      await expect(service.refresh(RAW_REFRESH_TOKEN, SESSION)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(refreshTokens.revokeFamily).toHaveBeenCalledWith('family-id');
    });
  });

  describe('logout', () => {
    it('revokes the session family of the refresh token', async () => {
      await service.logout(RAW_REFRESH_TOKEN);

      expect(refreshTokens.revokeFamily).toHaveBeenCalledWith('family-id');
    });

    it('revokes all sessions on logout-all', async () => {
      await service.logoutAll(user.id);

      expect(refreshTokens.revokeAllForUser).toHaveBeenCalledWith(user.id);
    });
  });

  describe('forgotPassword', () => {
    it('does nothing for unknown emails', async () => {
      usersService.findByEmail.mockResolvedValue(undefined);

      await expect(service.forgotPassword('nobody@example.com')).resolves.toBeUndefined();
      expect(resetTokens.create).not.toHaveBeenCalled();
      expect(notifications.sendPasswordReset).not.toHaveBeenCalled();
    });

    it('stores only the token hash and sends the raw token to the user', async () => {
      await service.forgotPassword(user.email);

      expect(resetTokens.invalidateForUser).toHaveBeenCalledWith(user.id, tx);
      const [sentUser, rawToken, expiresAt] = notifications.sendPasswordReset.mock.calls[0] ?? [];
      expect(sentUser).toBe(user);
      expect(expiresAt).toBeInstanceOf(Date);
      expect(resetTokens.create).toHaveBeenCalledWith(
        { userId: user.id, tokenHash: hashToken(rawToken ?? ''), expiresAt },
        tx,
      );
    });
  });

  describe('resetPassword', () => {
    it('updates the password and revokes all sessions', async () => {
      await service.resetPassword('reset-token', 'N3w-password');

      expect(resetTokens.consume).toHaveBeenCalledWith(hashToken('reset-token'), tx);
      expect(usersService.updatePassword).toHaveBeenCalledWith(user.id, 'N3w-password', tx);
      expect(refreshTokens.revokeAllForUser).toHaveBeenCalledWith(user.id, tx);
    });

    it('rejects invalid, used or expired tokens', async () => {
      resetTokens.consume.mockResolvedValue(undefined);

      await expect(service.resetPassword('bad', 'N3w-password')).rejects.toThrow(
        BadRequestException,
      );
      expect(usersService.updatePassword).not.toHaveBeenCalled();
    });
  });
});
