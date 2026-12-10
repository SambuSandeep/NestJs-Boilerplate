import { applyDecorators } from '@nestjs/common';
import { IsString, IsStrongPassword, MaxLength } from 'class-validator';

export const PASSWORD_MIN_LENGTH = 8;
/** Bounded to keep Argon2 hashing cost predictable. */
export const PASSWORD_MAX_LENGTH = 128;

export const IsPassword = (): PropertyDecorator =>
  applyDecorators(
    IsString(),
    MaxLength(PASSWORD_MAX_LENGTH),
    IsStrongPassword(
      {
        minLength: PASSWORD_MIN_LENGTH,
        minLowercase: 1,
        minUppercase: 1,
        minNumbers: 1,
        minSymbols: 0,
      },
      {
        message: `$property must be at least ${PASSWORD_MIN_LENGTH} characters and contain an upper-case letter, a lower-case letter and a number`,
      },
    ),
  );
