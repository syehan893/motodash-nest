import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ConflictError,
  ValidationError,
} from '../../domain/errors/domain.error';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import {
  EMPLOYEE_REPOSITORY,
  EmployeeRepository,
} from '../../domain/repositories/employee.repository';
import {
  USER_REPOSITORY,
  UserRepository,
} from '../../domain/repositories/user.repository';
import { PASSWORD_HASHER, PasswordHasher } from '../auth/password.hasher.port';
import { assertOwnedBranch, assertOwner } from './get-dashboard.use-case';

@Injectable()
export class CreateEmployeeUseCase {
  constructor(
    @Inject(EMPLOYEE_REPOSITORY)
    private readonly employees: EmployeeRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
    @Inject(PASSWORD_HASHER) private readonly passwords: PasswordHasher,
  ) {}

  async execute(
    command: {
      name: string;
      email?: string;
      phone?: string;
      password: string;
      branchIds: string[];
    },
    actor: { id: string; role: UserRole },
  ) {
    assertOwner(actor);

    if (!command.name?.trim()) {
      throw new ValidationError('name is required');
    }
    if (!command.password || command.password.length < 6) {
      throw new ValidationError('password must be at least 6 characters');
    }
    if (!command.email?.trim() && !command.phone?.trim()) {
      throw new ValidationError('email or phone is required');
    }
    if (!command.branchIds?.length) {
      throw new ValidationError('At least one branch assignment is required');
    }

    for (const branchId of command.branchIds) {
      await assertOwnedBranch(this.branches, actor.id, branchId);
    }

    if (command.email?.trim()) {
      const existing = await this.users.findByEmail(command.email.trim());
      if (existing) {
        throw new ConflictError('Email already in use');
      }
    }
    if (command.phone?.trim()) {
      const existing = await this.users.findByPhone(command.phone.trim());
      if (existing) {
        throw new ConflictError('Phone already in use');
      }
    }

    const passwordHash = await this.passwords.hash(command.password);
    const created = await this.employees.createWasher({
      name: command.name.trim(),
      email: command.email?.trim() || null,
      phone: command.phone?.trim() || null,
      passwordHash,
      branchIds: [...new Set(command.branchIds)],
    });

    return {
      id: created.user.id,
      name: created.user.name,
      email: created.user.email,
      phone: created.user.phone,
      isActive: created.user.isActive,
      branchIds: created.branchIds,
      branchNames: created.branchNames,
      createdAt: created.user.createdAt,
    };
  }
}
