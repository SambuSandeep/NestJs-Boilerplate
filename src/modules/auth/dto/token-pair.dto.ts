import { ApiProperty } from '@nestjs/swagger';

export class TokenPairDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT access token.',
    format: 'jwt',
  })
  accessToken!: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'JWT refresh token.',
    format: 'jwt',
  })
  refreshToken!: string;

  @ApiProperty({
    example: 'Bearer',
    enum: ['Bearer'],
    description: 'Token authentication scheme.',
  })
  tokenType!: 'Bearer';

  @ApiProperty({
    example: 900,
    description: 'Access token lifetime in seconds.',
  })
  expiresIn!: number;

  @ApiProperty({
    example: 604800,
    description: 'Refresh token lifetime in seconds.',
  })
  refreshExpiresIn!: number;
}
