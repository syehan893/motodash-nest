import { Inject, Injectable } from '@nestjs/common';
import { Membership } from '../../domain/entities/membership.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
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
export class AdjustMembershipUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    membershipId: string,
    input: {
      visitsRemaining?: number | null;
      expiresAt?: string | null;
      isActive?: boolean;
      customerName?: string | null;
      customerPhone?: string | null;
    },
    actor: { id: string; role: UserRole },
  ): Promise<Membership> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can adjust memberships');
    }

    const existing = await this.memberships.findMembershipById(membershipId);
    if (!existing) {
      throw new NotFoundError('Membership not found');
    }
    await assertBranchAccess(this.branches, existing.branchId, actor);

    if (
      input.visitsRemaining != null &&
      (!Number.isInteger(input.visitsRemaining) || input.visitsRemaining < 0)
    ) {
      throw new ValidationError('visitsRemaining must be a non-negative integer');
    }

    return this.memberships.adjustMembership(membershipId, {
      visitsRemaining: input.visitsRemaining,
      expiresAt:
        input.expiresAt === undefined
          ? undefined
          : input.expiresAt
            ? new Date(input.expiresAt)
            : null,
      isActive: input.isActive,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
    });
  }
}
