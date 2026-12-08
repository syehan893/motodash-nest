import { Inject, Injectable } from '@nestjs/common';
import { Membership } from '../../domain/entities/membership.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { ForbiddenError } from '../../domain/errors/domain.error';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import {
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';
import { assertBranchAccess } from '../common/assert-branch-access';

@Injectable()
export class ListActiveMembersUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    branchId: string,
    actor: { id: string; role: UserRole },
  ): Promise<Membership[]> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can list active members');
    }
    await assertBranchAccess(this.branches, branchId, actor);
    return this.memberships.listActiveMembers(branchId);
  }
}
