import { Inject, Injectable } from '@nestjs/common';
import { Membership } from '../../domain/entities/membership.entity';
import { MembershipType } from '../../domain/enums/membership-type.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ConflictError,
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

function generateCode(): string {
  const chunk = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MD-${chunk}`;
}

@Injectable()
export class CreateMembershipUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    command: {
      packageId: string;
      branchId: string;
      customerName?: string | null;
      customerPhone?: string | null;
      code?: string;
    },
    actor: { id: string; role: UserRole },
  ): Promise<Membership> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can issue memberships');
    }

    await assertBranchAccess(this.branches, command.branchId, actor);

    const pkg = await this.memberships.findPackageById(command.packageId);
    if (!pkg || !pkg.isActive || pkg.ownerId !== actor.id) {
      throw new NotFoundError('Membership package not found');
    }

    const code = (command.code?.trim() || generateCode()).toUpperCase();
    const existing = await this.memberships.findMembershipByCode(code);
    if (existing) {
      throw new ConflictError('Membership code already exists');
    }

    let visitsRemaining: number | null = null;
    let expiresAt: Date | null = null;
    if (pkg.type === MembershipType.VISIT_BASED) {
      visitsRemaining = pkg.visitQuota;
    } else {
      const days = pkg.durationDays ?? 30;
      expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }

    if (!command.customerPhone?.trim() && !command.customerName?.trim()) {
      throw new ValidationError('customerPhone or customerName is required');
    }

    return this.memberships.createMembership({
      packageId: pkg.id,
      branchId: command.branchId,
      code,
      customerName: command.customerName?.trim() || null,
      customerPhone: command.customerPhone?.trim() || null,
      visitsRemaining,
      expiresAt,
    });
  }
}
