export class TokenPairDto {
  accessToken!: string;
  refreshToken!: string;
  tokenType!: 'Bearer';
  /** Access token lifetime in seconds. */
  expiresIn!: number;
  /** Refresh token lifetime in seconds. */
  refreshExpiresIn!: number;
}
