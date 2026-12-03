import { Inject, Injectable } from '@nestjs/common';
import { Branch } from '../../domain/entities/branch.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
} from '../../domain/errors/domain.error';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';

/**
 * Validates that the actor can operate in the selected branch context.
 * Clients keep the branch id in app state; this endpoint confirms access.
 */
@Injectable()
export class SwitchBranchContextUseCase {
  constructor(
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    branchId: string,
    actor: { id: string; role: UserRole },
  ): Promise<{ branch: Branch; message: string }> {
    const branch = await this.branches.findById(branchId);
    if (!branch || !branch.isActive) {
      throw new NotFoundError('Branch not found');
    }

    if (actor.role === UserRole.OWNER) {
      if (branch.ownerId !== actor.id) {
        throw new ForbiddenError('You do not own this branch');
      }
    } else {
      const assigned = await this.branches.isUserAssigned(actor.id, branchId);
      if (!assigned) {
        throw new ForbiddenError('You are not assigned to this branch');
      }
    }

    return {
      branch,
      message: 'Branch context switched successfully',
    };
  }
}
