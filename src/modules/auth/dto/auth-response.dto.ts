import { ApiProperty } from '@nestjs/swagger';

import { UserResponseDto } from '@modules/users/dto/user-response.dto';

import { TokenPairDto } from './token-pair.dto';

export class AuthResponseDto {
  @ApiProperty({
    type: UserResponseDto,
    description: 'Authenticated or newly registered user.',
  })
  user!: UserResponseDto;

  @ApiProperty({
    type: TokenPairDto,
    description: 'Authentication token pair.',
  })
  tokens!: TokenPairDto;
}
