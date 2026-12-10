import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { IsPassword } from '@common/decorators/is-password.decorator';

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  token!: string;

  @IsPassword()
  password!: string;
}
