import type { Request } from 'express';

import type { Role } from '../enums/role.enum';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };
