import { Inject, Injectable } from '@nestjs/common';
import { Membership } from '../../domain/entities/membership.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
} from '../../domain/errors/domain.error';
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
export class CancelMembershipUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    membershipId: string,
    actor: { id: string; role: UserRole },
  ): Promise<Membership> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can cancel memberships');
    }
    const existing = await this.memberships.findMembershipById(membershipId);
    if (!existing) {
      throw new NotFoundError('Membership not found');
    }
    await assertBranchAccess(this.branches, existing.branchId, actor);
    return this.memberships.cancelMembership(membershipId);
  }
}
