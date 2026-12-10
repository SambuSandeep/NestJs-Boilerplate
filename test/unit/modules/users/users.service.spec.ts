import { ConflictException, NotFoundException } from '@nestjs/common';
import { DatabaseError } from 'pg';

import { Role } from '@common/enums/role.enum';
import type { PasswordHasherService } from '@common/security/password-hasher.service';
import { PostgresErrorCode } from '@database/database.errors';
import type { UsersRepository } from '@modules/users/users.repository';
import { UsersService } from '@modules/users/users.service';
import { buildUserRecord } from '@test/utils/factories';

describe('UsersService', () => {
  let repository: jest.Mocked<
    Pick<UsersRepository, 'findById' | 'findByEmail' | 'create' | 'updatePasswordHash'>
  >;
  let hasher: jest.Mocked<Pick<PasswordHasherService, 'hash'>>;
  let service: UsersService;

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn().mockResolvedValue(buildUserRecord()),
      updatePasswordHash: jest.fn(),
    };
    hasher = { hash: jest.fn().mockResolvedValue('hashed') };
    service = new UsersService(
      repository as unknown as UsersRepository,
      hasher as unknown as PasswordHasherService,
    );
  });

  it('hashes the password and normalizes input on create', async () => {
    await service.create({ name: '  Jane ', email: ' Jane@Example.COM ', password: 'Passw0rd!' });

    expect(hasher.hash).toHaveBeenCalledWith('Passw0rd!');
    expect(repository.create).toHaveBeenCalledWith(
      {
        name: 'Jane',
        email: 'jane@example.com',
        passwordHash: 'hashed',
        role: Role.USER,
        isActive: true,
      },
      undefined,
    );
  });

  it('maps duplicate emails to a conflict', async () => {
    const pgError = new DatabaseError('duplicate key', 0, 'error');
    pgError.code = PostgresErrorCode.UniqueViolation;
    pgError.constraint = 'users_email_unique';
    repository.create.mockRejectedValue(new Error('Failed query', { cause: pgError }));

    await expect(
      service.create({ name: 'Jane', email: 'jane@example.com', password: 'Passw0rd!' }),
    ).rejects.toThrow(ConflictException);
  });

  it('rethrows unrelated database errors', async () => {
    repository.create.mockRejectedValue(new Error('connection lost'));

    await expect(
      service.create({ name: 'Jane', email: 'jane@example.com', password: 'Passw0rd!' }),
    ).rejects.toThrow('connection lost');
  });

  it('looks up users by normalized email', async () => {
    await service.findByEmail(' JANE@example.com ');

    expect(repository.findByEmail).toHaveBeenCalledWith('jane@example.com', undefined);
  });

  it('throws NotFound when a required user does not exist', async () => {
    repository.findById.mockResolvedValue(undefined);

    await expect(service.getById('missing')).rejects.toThrow(NotFoundException);
  });

  it('stores a new hash when updating the password', async () => {
    await service.updatePassword('user-1', 'N3w-password');

    expect(repository.updatePasswordHash).toHaveBeenCalledWith('user-1', 'hashed', undefined);
  });
});
