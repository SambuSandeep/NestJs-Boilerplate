import { IsEmail, IsString, Length, MaxLength } from 'class-validator';

import { IsPassword } from '@common/decorators/is-password.decorator';
import { NormalizeEmail, Trim } from '@common/decorators/transform.decorators';

export class RegisterDto {
  @Trim()
  @IsString()
  @Length(2, 100)
  name!: string;

  @NormalizeEmail()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsPassword()
  password!: string;
}
