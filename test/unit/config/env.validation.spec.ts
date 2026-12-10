import { validateEnv } from '@config/env.validation';

const validEnv = {
  DATABASE_URL: 'postgres://user:pass@localhost:5432/app',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('validateEnv', () => {
  it('applies defaults and coerces types', () => {
    const env = validateEnv({ ...validEnv, PORT: '4000', DATABASE_SSL: 'true' });

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(4000);
    expect(env.DATABASE_SSL).toBe(true);
    expect(env.DATABASE_POOL_MAX).toBe(10);
    expect(env.REDIS_PORT).toBe(6379);
  });

  it('treats empty values as unset', () => {
    const env = validateEnv({ ...validEnv, PORT: '', JWT_ISSUER: '' });

    expect(env.PORT).toBe(3000);
    expect(env.JWT_ISSUER).toBeUndefined();
  });

  it('fails fast when required variables are missing', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL[\s\S]*JWT_ACCESS_SECRET/);
  });

  it('rejects non-postgres database URLs', () => {
    expect(() => validateEnv({ ...validEnv, DATABASE_URL: 'mysql://localhost/app' })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('rejects short JWT secrets', () => {
    expect(() => validateEnv({ ...validEnv, JWT_ACCESS_SECRET: 'short' })).toThrow(
      /at least 32 characters/,
    );
  });

  it('rejects identical access and refresh secrets', () => {
    expect(() =>
      validateEnv({ ...validEnv, JWT_REFRESH_SECRET: validEnv.JWT_ACCESS_SECRET }),
    ).toThrow(/must be different/);
  });

  it('rejects unknown NODE_ENV values', () => {
    expect(() => validateEnv({ ...validEnv, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
