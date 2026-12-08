import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
} from '../../domain/errors/domain.error';
import { BranchRepository } from '../../domain/repositories/branch.repository';

export async function assertBranchAccess(
  branches: BranchRepository,
  branchId: string,
  actor: { id: string; role: UserRole },
): Promise<void> {
  const branch = await branches.findById(branchId);
  if (!branch || !branch.isActive) {
    throw new NotFoundError('Branch not found');
  }

  if (actor.role === UserRole.OWNER) {
    if (branch.ownerId !== actor.id) {
      throw new ForbiddenError('You do not own this branch');
    }
    return;
  }

  const assigned = await branches.isUserAssigned(actor.id, branchId);
  if (!assigned) {
    throw new ForbiddenError('You are not assigned to this branch');
  }
}
