import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { CurrentUser } from '@common/decorators/current-user.decorator';

import { AuthService } from './auth.service';
import { AuthV2ProfileResponseDto } from './dto/auth-v2-profile-response.dto';

@ApiTags('Authentication V2')
@ApiBearerAuth()
@Controller({
  path: 'auth',
  version: '2',
})
export class AuthV2Controller {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile (v2)' })
  @ApiOkResponse({ type: AuthV2ProfileResponseDto })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async me(@CurrentUser('id') userId: string): Promise<AuthV2ProfileResponseDto> {
    const user = await this.authService.getProfile(userId);

    return {
      id: user.id,
      fullName: user.name,
      email: user.email,
      role: user.role,
      active: user.isActive,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };
  }
}
