import { Inject, Injectable } from '@nestjs/common';
import { Membership } from '../../domain/entities/membership.entity';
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
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';
import { assertBranchAccess } from '../common/assert-branch-access';

export type MembershipLookupResult = {
  membership: Membership;
  remaining: {
    visitsRemaining: number | null;
    expiresAt: Date | null;
    isExpired: boolean;
    usable: boolean;
  };
};

@Injectable()
export class LookupMembershipUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    query: { branchId: string; code?: string; phone?: string },
    actor: { id: string; role: UserRole },
  ): Promise<MembershipLookupResult[]> {
    await assertBranchAccess(this.branches, query.branchId, actor);

    if (!query.code?.trim() && !query.phone?.trim()) {
      throw new ValidationError('code or phone is required');
    }

    let found: Membership[] = [];
    if (query.code?.trim()) {
      const byCode = await this.memberships.findMembershipByCode(
        query.code.trim().toUpperCase(),
      );
      if (byCode && byCode.branchId === query.branchId) {
        found = [byCode];
      }
    } else if (query.phone?.trim()) {
      found = await this.memberships.findActiveByPhone(
        query.branchId,
        query.phone.trim(),
      );
    }

    if (found.length === 0) {
      throw new NotFoundError('No membership found');
    }

    return found.map((membership) => ({
      membership,
      remaining: {
        visitsRemaining: membership.visitsRemaining,
        expiresAt: membership.expiresAt,
        isExpired: membership.isExpired,
        usable:
          membership.isActive &&
          !membership.isExpired &&
          membership.hasVisitsRemaining,
      },
    }));
  }
}
