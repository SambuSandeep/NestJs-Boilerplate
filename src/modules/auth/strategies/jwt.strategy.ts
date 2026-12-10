import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { type AuthConfig, authConfig } from '@config/auth.config';
import { UsersService } from '@modules/users/users.service';

import type { AccessTokenPayload } from '../interfaces/jwt-payload.interface';

export const JWT_STRATEGY = 'jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, JWT_STRATEGY) {
  constructor(
    @Inject(authConfig.KEY) config: AuthConfig,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.accessToken.secret,
      issuer: config.issuer,
      audience: config.audience,
      algorithms: ['HS256'],
      ignoreExpiration: false,
    });
  }

  /** Reloads the user so deactivated or deleted accounts lose access immediately. */
  async validate(payload: AccessTokenPayload): Promise<AuthenticatedUser> {
    const user = await this.usersService.findById(payload.sub);

    if (!user?.isActive) {
      throw new UnauthorizedException('Authentication required');
    }

    return { id: user.id, email: user.email, name: user.name, role: user.role };
  }
}
