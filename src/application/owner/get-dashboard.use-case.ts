import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
} from '../../domain/errors/domain.error';
import {
  ANALYTICS_REPOSITORY,
  AnalyticsRepository,
  BranchDashboardStats,
} from '../../domain/repositories/analytics.repository';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import { resolveDateRange } from '../common/date-range';

@Injectable()
export class GetOwnerDashboardUseCase {
  constructor(
    @Inject(ANALYTICS_REPOSITORY)
    private readonly analytics: AnalyticsRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    actor: { id: string; role: UserRole },
    query: { branchId?: string },
  ): Promise<{
    scope: 'all' | 'branch';
    branchId: string | null;
    today: {
      revenueCents: number;
      jobsCount: number;
      activeQueueLength: number;
    };
    byBranch: BranchDashboardStats[];
  }> {
    assertOwner(actor);
    if (query.branchId) {
      await assertOwnedBranch(this.branches, actor.id, query.branchId);
    }

    const range = resolveDateRange({ preset: 'today' });
    const byBranch = await this.analytics.getDashboardStats(
      actor.id,
      range,
      query.branchId,
    );

    const today = byBranch.reduce(
      (acc, row) => ({
        revenueCents: acc.revenueCents + row.revenueCents,
        jobsCount: acc.jobsCount + row.jobsCount,
        activeQueueLength: acc.activeQueueLength + row.activeQueueLength,
      }),
      { revenueCents: 0, jobsCount: 0, activeQueueLength: 0 },
    );

    return {
      scope: query.branchId ? 'branch' : 'all',
      branchId: query.branchId ?? null,
      today,
      byBranch,
    };
  }
}

export function assertOwner(actor: { role: UserRole }): void {
  if (actor.role !== UserRole.OWNER) {
    throw new ForbiddenError('Only owners can access this resource');
  }
}

export async function assertOwnedBranch(
  branches: BranchRepository,
  ownerId: string,
  branchId: string,
): Promise<void> {
  const branch = await branches.findById(branchId);
  if (!branch || !branch.isActive || branch.ownerId !== ownerId) {
    throw new NotFoundError('Branch not found');
  }
}
