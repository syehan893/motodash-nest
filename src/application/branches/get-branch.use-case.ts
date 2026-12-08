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

@Injectable()
export class GetBranchUseCase {
  constructor(
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    branchId: string,
    actor: { id: string; role: UserRole },
  ): Promise<Branch> {
    const branch = await this.branches.findById(branchId);
    if (!branch || !branch.isActive) {
      throw new NotFoundError('Branch not found');
    }

    if (actor.role === UserRole.OWNER) {
      if (branch.ownerId !== actor.id) {
        throw new ForbiddenError('You do not own this branch');
      }
      return branch;
    }

    const assigned = await this.branches.isUserAssigned(actor.id, branchId);
    if (!assigned) {
      throw new ForbiddenError('You are not assigned to this branch');
    }

    return branch;
  }
}
