import type { UserResponseDto } from '@modules/users/dto/user-response.dto';

import type { TokenPairDto } from './token-pair.dto';

export class AuthResponseDto {
  user!: UserResponseDto;
  tokens!: TokenPairDto;
}
