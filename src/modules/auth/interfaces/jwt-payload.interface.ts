export interface AccessTokenPayload {
  sub: string;
}

export interface RefreshTokenPayload {
  sub: string;
  /** Refresh token record id. */
  jti: string;
  /** Token family (session) id shared by all rotations of one login. */
  fid: string;
}

export interface SessionContext {
  userAgent?: string;
  ipAddress?: string;
}
