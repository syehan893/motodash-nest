import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  NotFoundError,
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
import { assertOwnedBranch, assertOwner } from './get-dashboard.use-case';

@Injectable()
export class UpdateEmployeeUseCase {
  constructor(
    @Inject(EMPLOYEE_REPOSITORY)
    private readonly employees: EmployeeRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    washerId: string,
    input: { isActive?: boolean; branchIds?: string[] },
    actor: { id: string; role: UserRole },
  ) {
    assertOwner(actor);

    const existing = await this.employees.findWasherForOwner(actor.id, washerId);
    if (!existing) {
      throw new NotFoundError('Employee not found');
    }

    if (input.branchIds) {
      if (input.branchIds.length === 0) {
        throw new ValidationError('At least one branch assignment is required');
      }
      for (const branchId of input.branchIds) {
        await assertOwnedBranch(this.branches, actor.id, branchId);
      }
      await this.employees.replaceBranchAssignments(
        washerId,
        [...new Set(input.branchIds)],
      );
    }

    if (input.isActive !== undefined) {
      await this.employees.setActive(washerId, input.isActive);
    }

    const updated = await this.employees.findWasherForOwner(actor.id, washerId);
    if (!updated) {
      throw new NotFoundError('Employee not found');
    }

    return {
      id: updated.user.id,
      name: updated.user.name,
      email: updated.user.email,
      phone: updated.user.phone,
      isActive: updated.user.isActive,
      branchIds: updated.branchIds,
      branchNames: updated.branchNames,
      createdAt: updated.user.createdAt,
    };
  }
}
