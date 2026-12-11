import { ApiProperty } from '@nestjs/swagger';
import { IsJWT } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'Valid refresh JWT.',
    format: 'jwt',
    writeOnly: true,
  })
  @IsJWT()
  refreshToken!: string;
}
