import { Test } from '@nestjs/testing';

import { AuthController } from '@modules/auth/auth.controller';
import { AuthService } from '@modules/auth/auth.service';

describe('AuthController', () => {
  const session = { userAgent: 'jest', ipAddress: '127.0.0.1' };
  let controller: AuthController;
  let authService: jest.Mocked<
    Pick<
      AuthService,
      | 'register'
      | 'login'
      | 'refresh'
      | 'logout'
      | 'logoutAll'
      | 'forgotPassword'
      | 'resetPassword'
      | 'getProfile'
    >
  >;

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
      logoutAll: jest.fn(),
      forgotPassword: jest.fn(),
      resetPassword: jest.fn(),
      getProfile: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = moduleRef.get(AuthController);
  });

  it('delegates register with session metadata', async () => {
    const dto = { name: 'Jane', email: 'jane@example.com', password: 'Passw0rd!' };

    await controller.register(dto, session);

    expect(authService.register).toHaveBeenCalledWith(dto, session);
  });

  it('delegates login with session metadata', async () => {
    const dto = { email: 'jane@example.com', password: 'Passw0rd!' };

    await controller.login(dto, session);

    expect(authService.login).toHaveBeenCalledWith(dto, session);
  });

  it('passes only the refresh token on refresh and logout', async () => {
    await controller.refresh({ refreshToken: 'token' }, session);
    await controller.logout({ refreshToken: 'token' });

    expect(authService.refresh).toHaveBeenCalledWith('token', session);
    expect(authService.logout).toHaveBeenCalledWith('token');
  });

  it('uses the authenticated user id for logout-all and me', async () => {
    await controller.logoutAll('user-1');
    await controller.me('user-1');

    expect(authService.logoutAll).toHaveBeenCalledWith('user-1');
    expect(authService.getProfile).toHaveBeenCalledWith('user-1');
  });

  it('delegates password reset flows', async () => {
    await controller.forgotPassword({ email: 'jane@example.com' });
    await controller.resetPassword({ token: 'reset', password: 'N3w-password' });

    expect(authService.forgotPassword).toHaveBeenCalledWith('jane@example.com');
    expect(authService.resetPassword).toHaveBeenCalledWith('reset', 'N3w-password');
  });
});
