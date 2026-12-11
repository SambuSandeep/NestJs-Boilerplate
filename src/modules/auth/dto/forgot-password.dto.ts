import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

import { NormalizeEmail } from '@common/decorators/transform.decorators';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'john@example.com',
    description: 'Email address associated with the account.',
    maxLength: 255,
  })
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(255)
  email!: string;
}
