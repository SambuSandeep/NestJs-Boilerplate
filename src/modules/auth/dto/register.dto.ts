import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';

import { IsPassword } from '@common/decorators/is-password.decorator';
import { NormalizeEmail, Trim } from '@common/decorators/transform.decorators';

export class RegisterDto {
  @ApiProperty({
    example: 'John Doe',
    description: 'Full name of the user.',
    minLength: 2,
    maxLength: 100,
  })
  @Trim()
  @IsString()
  @Length(2, 100)
  name!: string;

  @ApiProperty({
    example: 'john@example.com',
    description: 'User email address.',
    maxLength: 255,
  })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    example: 'StrongPassword123!',
    description: 'Password meeting the configured password policy.',
    writeOnly: true,
  })
  @IsPassword()
  password!: string;
}
