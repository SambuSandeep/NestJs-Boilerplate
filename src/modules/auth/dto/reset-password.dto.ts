import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { IsPassword } from '@common/decorators/is-password.decorator';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'password-reset-token',
    description: 'Single-use password reset token.',
    maxLength: 256,
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  token!: string;

  @ApiProperty({
    example: 'NewStrongPassword123!',
    description: 'New password meeting the configured password policy.',
    writeOnly: true,
  })
  @IsPassword()
  password!: string;
}
