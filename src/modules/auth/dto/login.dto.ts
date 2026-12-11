import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { PASSWORD_MAX_LENGTH } from '@common/decorators/is-password.decorator';
import { NormalizeEmail } from '@common/decorators/transform.decorators';

export class LoginDto {
  @ApiProperty({
    example: 'john@example.com',
    description: 'Registered user email address.',
    maxLength: 255,
  })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @ApiProperty({
    example: 'StrongPassword123!',
    description: 'User password.',
    maxLength: PASSWORD_MAX_LENGTH,
    writeOnly: true,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(PASSWORD_MAX_LENGTH)
  password!: string;
}
