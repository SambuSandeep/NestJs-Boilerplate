import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { Role } from '@common/enums/role.enum';
import { PasswordHasherService } from '@common/security/password-hasher.service';
import { isUniqueViolation } from '@database/database.errors';
import type { DbExecutor } from '@database/database.types';
import type { UserRecord } from '@database/schema';

import { UsersRepository } from './users.repository';

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role?: Role;
  isActive?: boolean;
}

const EMAIL_UNIQUE_CONSTRAINT = 'users_email_unique';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordHasher: PasswordHasherService,
  ) {}

  findById(id: string, executor?: DbExecutor): Promise<UserRecord | undefined> {
    return this.usersRepository.findById(id, executor);
  }

  findByEmail(email: string, executor?: DbExecutor): Promise<UserRecord | undefined> {
    return this.usersRepository.findByEmail(normalizeEmail(email), executor);
  }

  async getById(id: string): Promise<UserRecord> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async create(input: CreateUserInput, executor?: DbExecutor): Promise<UserRecord> {
    const passwordHash = await this.passwordHasher.hash(input.password);

    try {
      return await this.usersRepository.create(
        {
          name: input.name.trim(),
          email: normalizeEmail(input.email),
          passwordHash,
          role: input.role ?? Role.USER,
          isActive: input.isActive ?? true,
        },
        executor,
      );
    } catch (error) {
      if (isUniqueViolation(error, EMAIL_UNIQUE_CONSTRAINT)) {
        throw new ConflictException('A user with this email already exists');
      }
      throw error;
    }
  }

  async updatePassword(id: string, password: string, executor?: DbExecutor): Promise<void> {
    const passwordHash = await this.passwordHasher.hash(password);
    await this.usersRepository.updatePasswordHash(id, passwordHash, executor);
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
