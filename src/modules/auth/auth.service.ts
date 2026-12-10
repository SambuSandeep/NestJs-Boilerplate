import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { PasswordHasherService } from '@common/security/password-hasher.service';
import { generateOpaqueToken, hashToken, tokenMatchesHash } from '@common/security/token-hash.util';
import { type AuthConfig, authConfig } from '@config/auth.config';
import { DatabaseService } from '@database/database.service';
import type { RefreshTokenRecord } from '@database/schema';
import { UserResponseDto } from '@modules/users/dto/user-response.dto';
import { UsersService } from '@modules/users/users.service';

import type { AuthResponseDto } from './dto/auth-response.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { TokenPairDto } from './dto/token-pair.dto';
import type { SessionContext } from './interfaces/jwt-payload.interface';
import { PasswordResetTokensRepository } from './repositories/password-reset-tokens.repository';
import { RefreshTokensRepository } from './repositories/refresh-tokens.repository';
import { AuthNotificationService } from './services/auth-notification.service';
import { TokenService } from './services/token.service';

const INVALID_CREDENTIALS = 'Invalid email or password';
const INVALID_REFRESH_TOKEN = 'Invalid or expired refresh token';

class RefreshTokenReuseError extends Error {}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private dummyPasswordHash?: Promise<string>;

  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasherService,
    private readonly tokenService: TokenService,
    private readonly refreshTokensRepository: RefreshTokensRepository,
    private readonly passwordResetTokensRepository: PasswordResetTokensRepository,
    private readonly notifications: AuthNotificationService,
    private readonly database: DatabaseService,
    @Inject(authConfig.KEY) private readonly config: AuthConfig,
  ) {}

  async register(dto: RegisterDto, session: SessionContext): Promise<AuthResponseDto> {
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: dto.password,
    });
    const tokens = await this.tokenService.issueTokenPair(user.id, session);

    return { user: UserResponseDto.fromRecord(user), tokens };
  }

  async login(dto: LoginDto, session: SessionContext): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(dto.email);

    // Verify against a dummy hash for unknown emails so response timing does not reveal accounts.
    const passwordHash = user?.passwordHash ?? (await this.getDummyPasswordHash());
    const passwordValid = await this.passwordHasher.verify(passwordHash, dto.password);

    if (!user || !passwordValid) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (!user.isActive) {
      throw new ForbiddenException('This account has been disabled');
    }
    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      await this.usersService.updatePassword(user.id, dto.password);
    }

    const tokens = await this.tokenService.issueTokenPair(user.id, session);
    return { user: UserResponseDto.fromRecord(user), tokens };
  }

  /**
   * Rotates a refresh token. Presenting an already-used token is treated as theft: the whole
   * token family (session) is revoked and the caller must log in again.
   */
  async refresh(refreshToken: string, session: SessionContext): Promise<TokenPairDto> {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);
    const record = await this.refreshTokensRepository.findById(payload.jti);

    if (
      !record ||
      record.userId !== payload.sub ||
      !tokenMatchesHash(refreshToken, record.tokenHash)
    ) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }
    if (record.revokedAt) {
      await this.handleRefreshTokenReuse(record);
    }
    if (record.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    const user = await this.usersService.findById(record.userId);
    if (!user?.isActive) {
      await this.refreshTokensRepository.revokeFamily(record.familyId);
      throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
    }

    const nextTokenId = randomUUID();
    try {
      return await this.database.transaction(async (tx) => {
        const rotated = await this.refreshTokensRepository.revokeIfActive(
          record.id,
          nextTokenId,
          tx,
        );
        if (!rotated) {
          throw new RefreshTokenReuseError();
        }
        return this.tokenService.issueTokenPair(user.id, session, {
          familyId: record.familyId,
          tokenId: nextTokenId,
          executor: tx,
        });
      });
    } catch (error) {
      if (error instanceof RefreshTokenReuseError) {
        await this.handleRefreshTokenReuse(record);
      }
      throw error;
    }
  }

  /** Ends the session the refresh token belongs to. Idempotent for already revoked sessions. */
  async logout(refreshToken: string): Promise<void> {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);
    const record = await this.refreshTokensRepository.findById(payload.jti);

    if (
      record &&
      record.userId === payload.sub &&
      tokenMatchesHash(refreshToken, record.tokenHash)
    ) {
      await this.refreshTokensRepository.revokeFamily(record.familyId);
    }
  }

  async logoutAll(userId: string): Promise<void> {
    await this.refreshTokensRepository.revokeAllForUser(userId);
  }

  /** Always succeeds silently so the endpoint cannot be used to discover registered emails. */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.usersService.findByEmail(email);
    if (!user?.isActive) {
      return;
    }

    const token = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + this.config.passwordResetTtlSeconds * 1000);

    await this.database.transaction(async (tx) => {
      await this.passwordResetTokensRepository.invalidateForUser(user.id, tx);
      await this.passwordResetTokensRepository.create(
        { userId: user.id, tokenHash: hashToken(token), expiresAt },
        tx,
      );
    });

    this.notifications.sendPasswordReset(user, token, expiresAt);
  }

  /** Sets a new password and revokes every session of the user. */
  async resetPassword(token: string, password: string): Promise<void> {
    await this.database.transaction(async (tx) => {
      const userId = await this.passwordResetTokensRepository.consume(hashToken(token), tx);
      if (!userId) {
        throw new BadRequestException('Invalid or expired password reset token');
      }

      await this.usersService.updatePassword(userId, password, tx);
      await this.refreshTokensRepository.revokeAllForUser(userId, tx);
    });
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    return UserResponseDto.fromRecord(await this.usersService.getById(userId));
  }

  private async handleRefreshTokenReuse(record: RefreshTokenRecord): Promise<never> {
    const revoked = await this.refreshTokensRepository.revokeFamily(record.familyId);
    this.logger.warn(
      `Refresh token reuse detected for user ${record.userId}; revoked ${revoked} token(s) in family ${record.familyId}`,
    );
    throw new UnauthorizedException(INVALID_REFRESH_TOKEN);
  }

  private getDummyPasswordHash(): Promise<string> {
    this.dummyPasswordHash ??= this.passwordHasher.hash(generateOpaqueToken());
    return this.dummyPasswordHash;
  }
}
