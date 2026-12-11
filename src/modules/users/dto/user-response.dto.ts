import { ApiProperty } from '@nestjs/swagger';

import { Role } from '@common/enums/role.enum';
import type { UserRecord } from '@database/schema';

/** Public representation of a user. Never includes credentials. */
export class UserResponseDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Unique user identifier.',
    format: 'uuid',
  })
  id!: string;

  @ApiProperty({
    example: 'John Doe',
    description: 'Full name of the user.',
  })
  name!: string;

  @ApiProperty({
    example: 'john@example.com',
    description: 'User email address.',
    format: 'email',
  })
  email!: string;

  @ApiProperty({
    enum: Role,
    enumName: 'Role',
    example: Role.USER,
    description: 'User role.',
  })
  role!: Role;

  @ApiProperty({
    example: true,
    description: 'Whether the user account is active.',
  })
  isActive!: boolean;

  @ApiProperty({
    example: '2026-12-11T09:00:00.000Z',
    type: String,
    format: 'date-time',
    description: 'Account creation timestamp.',
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-12-11T09:00:00.000Z',
    type: String,
    format: 'date-time',
    description: 'Last account update timestamp.',
  })
  updatedAt!: Date;

  static fromRecord(record: UserRecord): UserResponseDto {
    return Object.assign(new UserResponseDto(), {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
