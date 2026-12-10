import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { hashToken } from '@common/security/token-hash.util';
import type { AuthConfig } from '@config/auth.config';
import type { RefreshTokensRepository } from '@modules/auth/repositories/refresh-tokens.repository';
import { TokenService } from '@modules/auth/services/token.service';

const config: AuthConfig = {
  accessToken: { secret: 'a'.repeat(32), ttlSeconds: 900 },
  refreshToken: { secret: 'r'.repeat(32), ttlSeconds: 3600 },
  issuer: 'test-issuer',
  audience: 'test-audience',
  passwordResetTtlSeconds: 3600,
};

describe('TokenService', () => {
  const jwtService = new JwtService();
  let repository: jest.Mocked<Pick<RefreshTokensRepository, 'create'>>;
  let service: TokenService;

  beforeEach(() => {
    repository = { create: jest.fn().mockResolvedValue(undefined) };
    service = new TokenService(
      jwtService,
      repository as unknown as RefreshTokensRepository,
      config,
    );
  });

  it('issues signed access and refresh tokens and stores only the refresh token hash', async () => {
    const tokens = await service.issueTokenPair('user-1', { userAgent: 'jest' });

    const access = await jwtService.verifyAsync<{ sub: string }>(tokens.accessToken, {
      secret: config.accessToken.secret,
      issuer: config.issuer,
      audience: config.audience,
    });
    expect(access.sub).toBe('user-1');
    expect(tokens).toMatchObject({ tokenType: 'Bearer', expiresIn: 900, refreshExpiresIn: 3600 });

    const stored = repository.create.mock.calls[0]?.[0];
    expect(stored?.tokenHash).toBe(hashToken(tokens.refreshToken));
    expect(stored).not.toHaveProperty('token');
    expect(stored?.userAgent).toBe('jest');
  });

  it('keeps the family id when rotating', async () => {
    const tokens = await service.issueTokenPair(
      'user-1',
      {},
      { familyId: 'family-1', tokenId: 'jti-1' },
    );

    await expect(service.verifyRefreshToken(tokens.refreshToken)).resolves.toEqual({
      sub: 'user-1',
      jti: 'jti-1',
      fid: 'family-1',
    });
  });

  it('rejects access tokens presented as refresh tokens', async () => {
    const tokens = await service.issueTokenPair('user-1', {});

    await expect(service.verifyRefreshToken(tokens.accessToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects expired refresh tokens', async () => {
    const expired = await jwtService.signAsync(
      { sub: 'user-1', jti: 'jti', fid: 'fid' },
      {
        secret: config.refreshToken.secret,
        issuer: config.issuer,
        audience: config.audience,
        expiresIn: -10,
      },
    );

    await expect(service.verifyRefreshToken(expired)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects tokens with a different audience', async () => {
    const foreign = await jwtService.signAsync(
      { sub: 'user-1', jti: 'jti', fid: 'fid' },
      { secret: config.refreshToken.secret, issuer: config.issuer, audience: 'other-app' },
    );

    await expect(service.verifyRefreshToken(foreign)).rejects.toThrow(UnauthorizedException);
  });
});
