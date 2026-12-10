import type { ExecutionContext } from '@nestjs/common';

import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';

export function createHttpExecutionContext(user?: AuthenticatedUser): ExecutionContext {
  const request = { user };

  return {
    getHandler: () => function handler() {},
    getClass: () => class TestController {},
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => ({}),
      getNext: () => () => undefined,
    }),
  } as unknown as ExecutionContext;
}
