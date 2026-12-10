import { z } from 'zod';

export const NODE_ENVIRONMENTS = ['development', 'production', 'test'] as const;
export type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];

const port = z.coerce.number().int().min(1).max(65535);
const positiveInt = z.coerce.number().int().positive();
const nonNegativeInt = z.coerce.number().int().nonnegative();
const secret = z.string().min(32, 'must be at least 32 characters');

export const envSchema = z
  .object({
    NODE_ENV: z.enum(NODE_ENVIRONMENTS).default('development'),
    APP_NAME: z.string().min(1).default('nestjs-boilerplate'),
    PORT: port.default(3000),
    HOST: z.string().min(1).default('0.0.0.0'),

    DATABASE_URL: z
      .url({ protocol: /^postgres(ql)?$/ })
      .describe('postgres://user:password@host:port/database'),
    DATABASE_POOL_MAX: positiveInt.default(10),
    DATABASE_POOL_IDLE_TIMEOUT_MS: nonNegativeInt.default(30_000),
    DATABASE_CONNECTION_TIMEOUT_MS: positiveInt.default(5_000),
    DATABASE_STATEMENT_TIMEOUT_MS: positiveInt.default(30_000),
    DATABASE_SSL: z.stringbool().default(false),
    DATABASE_SSL_REJECT_UNAUTHORIZED: z.stringbool().default(true),
    DATABASE_LOGGING: z.stringbool().default(false),

    JWT_ACCESS_SECRET: secret,
    JWT_ACCESS_TTL_SECONDS: positiveInt.default(900),
    JWT_REFRESH_SECRET: secret,
    JWT_REFRESH_TTL_SECONDS: positiveInt.default(604_800),
    JWT_ISSUER: z.string().min(1).optional(),
    JWT_AUDIENCE: z.string().min(1).optional(),
    PASSWORD_RESET_TTL_SECONDS: positiveInt.default(3_600),

    REDIS_HOST: z.string().min(1).default('localhost'),
    REDIS_PORT: port.default(6379),
    REDIS_USERNAME: z.string().min(1).optional(),
    REDIS_PASSWORD: z.string().min(1).optional(),
    REDIS_DB: nonNegativeInt.default(0),
    REDIS_TLS: z.stringbool().default(false),
    REDIS_KEY_PREFIX: z.string().default(''),
  })
  .refine((env) => env.JWT_ACCESS_SECRET !== env.JWT_REFRESH_SECRET, {
    message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different',
    path: ['JWT_REFRESH_SECRET'],
  });

export type Env = z.infer<typeof envSchema>;

/** Empty values (e.g. `JWT_ISSUER=`) are treated as unset so defaults and `optional()` apply. */
function withoutEmptyValues(raw: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== ''));
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(withoutEmptyValues(raw));

  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}
