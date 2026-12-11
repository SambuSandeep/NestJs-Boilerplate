import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';

import type { Database } from '@database/database.types';
import type { TokenPairDto } from '@modules/auth/dto/token-pair.dto';
import { AuthNotificationService } from '@modules/auth/services/auth-notification.service';
import { createTestApp } from '@test/utils/create-test-app';
import { truncateAllTables } from '@test/utils/database';

interface AuthBody {
  user: Record<string, unknown>;
  tokens: TokenPairDto;
}

const PASSWORD = 'Sup3r-secret-pass';
const credentials = { name: 'E2E User', email: 'e2e.user@example.com', password: PASSWORD };

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    await truncateAllTables(db);
  });

  afterAll(async () => {
    await truncateAllTables(db);
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const BASE_PREFIX = '/api/v1/auth';

  async function login(password = PASSWORD): Promise<TokenPairDto> {
    const response = await http()
      .post(`${BASE_PREFIX}/login`)
      .send({ email: credentials.email, password })
      .expect(200);
    return (response.body as AuthBody).tokens;
  }

  describe('registration', () => {
    it('registers a user without exposing credentials', async () => {
      const response = await http().post(`${BASE_PREFIX}/register`).send(credentials).expect(201);
      const body = response.body as AuthBody;

      expect(body.user).toMatchObject({ email: credentials.email, role: 'USER', isActive: true });
      expect(body.user).not.toHaveProperty('passwordHash');
      expect(body.tokens.tokenType).toBe('Bearer');
    });

    it('rejects duplicate emails case-insensitively', async () => {
      await http()
        .post(`${BASE_PREFIX}/register`)
        .send({ ...credentials, email: 'E2E.User@Example.com' })
        .expect(409);
    });

    it('rejects weak passwords', async () => {
      await http()
        .post(`${BASE_PREFIX}/register`)
        .send({ ...credentials, email: 'weak@example.com', password: 'password' })
        .expect(400);
    });

    it('rejects unknown properties such as a self-assigned role', async () => {
      await http()
        .post(`${BASE_PREFIX}/register`)
        .send({ ...credentials, email: 'admin-wannabe@example.com', role: 'ADMIN' })
        .expect(400);
    });

    it('returns a structured validation error for invalid input', async () => {
      const response = await http()
        .post(`${BASE_PREFIX}/register`)
        .send({ email: 'invalid-email' })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        statusCode: 400,
        message: 'Validation failed',
        path: `${BASE_PREFIX}/register`,
      });

      expect((response.body as Record<string, unknown>)['errors']).toEqual(expect.any(Array));
      expect((response.body as Record<string, unknown>)['timestamp']).toEqual(expect.any(String));
    });
  });

  describe('login and protected routes', () => {
    it('rejects invalid credentials', async () => {
      await http()
        .post(`${BASE_PREFIX}/login`)
        .send({ email: credentials.email, password: 'Wr0ng-password' })
        .expect(401);
    });

    it('protects /auth/me and returns the current user with a valid access token', async () => {
      await http().get(`${BASE_PREFIX}/me`).expect(401);
      await http().get(`${BASE_PREFIX}/me`).set('Authorization', 'Bearer not-a-jwt').expect(401);

      const { accessToken } = await login();
      const response = await http()
        .get(`${BASE_PREFIX}/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toMatchObject({ email: credentials.email });
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('does not accept a refresh token as an access token', async () => {
      const { refreshToken } = await login();

      await http()
        .get(`${BASE_PREFIX}/me`)
        .set('Authorization', `Bearer ${refreshToken}`)
        .expect(401);
    });
  });

  describe('refresh token rotation', () => {
    it('rotates tokens and revokes the family when an old token is reused', async () => {
      const original = await login();

      const rotated = await http()
        .post(`${BASE_PREFIX}/refresh`)
        .send({ refreshToken: original.refreshToken })
        .expect(200);
      const next = rotated.body as TokenPairDto;
      expect(next.refreshToken).not.toBe(original.refreshToken);

      await http()
        .post(`${BASE_PREFIX}/refresh`)
        .send({ refreshToken: original.refreshToken })
        .expect(401);
      await http()
        .post(`${BASE_PREFIX}/refresh`)
        .send({ refreshToken: next.refreshToken })
        .expect(401);
    });

    it('logout revokes the session', async () => {
      const { refreshToken } = await login();

      await http().post(`${BASE_PREFIX}/logout`).send({ refreshToken }).expect(204);
      await http().post(`${BASE_PREFIX}/refresh`).send({ refreshToken }).expect(401);
    });

    it('logout-all revokes every session of the user', async () => {
      const first = await login();
      const second = await login();

      await http()
        .post(`${BASE_PREFIX}/logout-all`)
        .set('Authorization', `Bearer ${second.accessToken}`)
        .expect(204);

      await http()
        .post(`${BASE_PREFIX}/refresh`)
        .send({ refreshToken: first.refreshToken })
        .expect(401);
      await http()
        .post(`${BASE_PREFIX}/refresh`)
        .send({ refreshToken: second.refreshToken })
        .expect(401);
    });
  });

  describe('password reset', () => {
    it('responds identically for unknown emails', async () => {
      await http()
        .post(`${BASE_PREFIX}/forgot-password`)
        .send({ email: 'unknown@example.com' })
        .expect(202);
    });

    it('resets the password with a single-use token and revokes existing sessions', async () => {
      const notifications = app.get(AuthNotificationService);
      const sendSpy = jest
        .spyOn(notifications, 'sendPasswordReset')
        .mockImplementation(() => undefined);
      const session = await login();

      await http()
        .post(`${BASE_PREFIX}/forgot-password`)
        .send({ email: credentials.email })
        .expect(202);
      const resetToken = sendSpy.mock.calls[0]?.[1];
      expect(resetToken).toEqual(expect.any(String));

      const newPassword = 'Brand-n3w-password';
      await http()
        .post(`${BASE_PREFIX}/reset-password`)
        .send({ token: resetToken, password: newPassword })
        .expect(204);

      await http()
        .post(`${BASE_PREFIX}/reset-password`)
        .send({ token: resetToken, password: 'An0ther-password' })
        .expect(400);
      await http()
        .post(`${BASE_PREFIX}/refresh`)
        .send({ refreshToken: session.refreshToken })
        .expect(401);
      await http()
        .post(`${BASE_PREFIX}/login`)
        .send({ email: credentials.email, password: PASSWORD })
        .expect(401);
      await login(newPassword);
    });
  });
});
