import { Inject, Injectable } from '@nestjs/common';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ANALYTICS_REPOSITORY,
  AnalyticsRepository,
} from '../../domain/repositories/analytics.repository';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import { DatePreset, resolveDateRange } from '../common/date-range';
import { assertOwnedBranch, assertOwner } from './get-dashboard.use-case';

@Injectable()
export class GetOwnerAnalyticsUseCase {
  constructor(
    @Inject(ANALYTICS_REPOSITORY)
    private readonly analytics: AnalyticsRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    actor: { id: string; role: UserRole },
    query: {
      preset?: DatePreset;
      from?: string;
      to?: string;
      branchId?: string;
    },
  ) {
    assertOwner(actor);
    if (query.branchId) {
      await assertOwnedBranch(this.branches, actor.id, query.branchId);
    }

    const range = resolveDateRange(query);
    const [
      revenueByBranch,
      revenueByService,
      jobsByWasher,
      summary,
    ] = await Promise.all([
      this.analytics.getRevenueByBranch(actor.id, range, query.branchId),
      this.analytics.getRevenueByService(actor.id, range, query.branchId),
      this.analytics.getJobsByWasher(actor.id, range, query.branchId),
      this.analytics.getCompletedJobsSummary(actor.id, range, query.branchId),
    ]);

    const averageJobValueCents =
      summary.totalJobs === 0
        ? 0
        : Math.round(summary.totalRevenueCents / summary.totalJobs);

    return {
      preset: range.preset,
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      branchId: query.branchId ?? null,
      totalRevenueCents: summary.totalRevenueCents,
      totalJobs: summary.totalJobs,
      averageJobValueCents,
      revenueByBranch,
      revenueByService,
      jobsByWasher,
    };
  }
}
