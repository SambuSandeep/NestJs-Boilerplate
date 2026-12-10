import type { Role } from '@common/enums/role.enum';
import type { UserRecord } from '@database/schema';

/** Public representation of a user. Never includes credentials. */
export class UserResponseDto {
  id!: string;
  name!: string;
  email!: string;
  role!: Role;
  isActive!: boolean;
  createdAt!: Date;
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
