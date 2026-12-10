import { randomUUID } from 'node:crypto';

import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { hashToken } from '@common/security/token-hash.util';
import { type AuthConfig, authConfig } from '@config/auth.config';
import type { DbExecutor } from '@database/database.types';

import type { TokenPairDto } from '../dto/token-pair.dto';
import type {
  AccessTokenPayload,
  RefreshTokenPayload,
  SessionContext,
} from '../interfaces/jwt-payload.interface';
import { RefreshTokensRepository } from '../repositories/refresh-tokens.repository';

const JWT_ALGORITHM = 'HS256';
const USER_AGENT_MAX_LENGTH = 512;

export interface IssueTokenOptions {
  /** Reuse an existing family when rotating; a new family (session) is started otherwise. */
  familyId?: string;
  tokenId?: string;
  executor?: DbExecutor;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly refreshTokensRepository: RefreshTokensRepository,
    @Inject(authConfig.KEY) private readonly config: AuthConfig,
  ) {}

  async issueTokenPair(
    userId: string,
    session: SessionContext,
    options: IssueTokenOptions = {},
  ): Promise<TokenPairDto> {
    const tokenId = options.tokenId ?? randomUUID();
    const familyId = options.familyId ?? randomUUID();
    const { accessToken: access, refreshToken: refresh } = this.config;

    const accessPayload: AccessTokenPayload = { sub: userId };
    const refreshPayload: RefreshTokenPayload = { sub: userId, jti: tokenId, fid: familyId };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: access.secret,
        expiresIn: access.ttlSeconds,
        issuer: this.config.issuer,
        audience: this.config.audience,
        algorithm: JWT_ALGORITHM,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: refresh.secret,
        expiresIn: refresh.ttlSeconds,
        issuer: this.config.issuer,
        audience: this.config.audience,
        algorithm: JWT_ALGORITHM,
      }),
    ]);

    await this.refreshTokensRepository.create(
      {
        id: tokenId,
        userId,
        familyId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refresh.ttlSeconds * 1000),
        userAgent: session.userAgent?.slice(0, USER_AGENT_MAX_LENGTH),
        ipAddress: session.ipAddress,
      },
      options.executor,
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: access.ttlSeconds,
      refreshExpiresIn: refresh.ttlSeconds,
    };
  }

  /** Verifies signature, expiry, issuer and audience of a refresh token. */
  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<Partial<RefreshTokenPayload>>(token, {
        secret: this.config.refreshToken.secret,
        issuer: this.config.issuer,
        audience: this.config.audience,
        algorithms: [JWT_ALGORITHM],
      });

      if (
        typeof payload.sub !== 'string' ||
        typeof payload.jti !== 'string' ||
        typeof payload.fid !== 'string'
      ) {
        throw new Error('Malformed refresh token payload');
      }

      return { sub: payload.sub, jti: payload.jti, fid: payload.fid };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
}
