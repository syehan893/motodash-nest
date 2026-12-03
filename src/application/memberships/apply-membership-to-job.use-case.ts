import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import { Membership } from '../../domain/entities/membership.entity';
import { TERMINAL_JOB_STATUSES } from '../../domain/enums/job-status.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  NotFoundError,
  ValidationError,
} from '../../domain/errors/domain.error';
import { computePayableCents } from '../../domain/membership/payable';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import {
  JOB_REPOSITORY,
  JobRepository,
} from '../../domain/repositories/job.repository';
import {
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';
import { assertBranchAccess } from '../common/assert-branch-access';
import { JOB_EVENTS, JobEventsPublisher } from '../jobs/job-events.port';

export type ApplyMembershipResult = {
  job: Job;
  membership: Membership;
  remainingBeforeApply: {
    visitsRemaining: number | null;
    expiresAt: Date | null;
  };
  coveredCents: number;
  payableCents: number;
  coveredServiceNames: string[];
};

@Injectable()
export class ApplyMembershipToJobUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
    @Inject(JOB_EVENTS) private readonly events: JobEventsPublisher,
  ) {}

  async execute(
    command: {
      jobId: string;
      membershipId?: string;
      code?: string;
      phone?: string;
    },
    actor: { id: string; role: UserRole },
  ): Promise<ApplyMembershipResult> {
    const job = await this.jobs.findById(command.jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }
    await assertBranchAccess(this.branches, job.branchId, actor);

    if (TERMINAL_JOB_STATUSES.includes(job.status)) {
      throw new ValidationError('Cannot apply membership to a terminal job');
    }
    if (job.services.length === 0) {
      throw new ValidationError(
        'Add services before applying a membership',
      );
    }

    const membership = await this.resolveMembership(command, job.branchId);
    if (!membership.isActive || membership.isExpired || !membership.hasVisitsRemaining) {
      throw new ValidationError('Membership is not usable');
    }
    if (!membership.packageInfo) {
      throw new ValidationError('Membership package is missing');
    }

    const remainingBeforeApply = {
      visitsRemaining: membership.visitsRemaining,
      expiresAt: membership.expiresAt,
    };

    const payable = computePayableCents(
      job.services,
      membership.packageInfo.applicableServiceNames,
    );

    await this.memberships.applyToJob({
      jobId: job.id,
      membershipId: membership.id,
      payableCents: payable.payableCents,
    });

    const updated = await this.jobs.findById(job.id);
    if (!updated) {
      throw new NotFoundError('Job not found after applying membership');
    }

    this.events.publish({
      type: 'job.updated',
      branchId: job.branchId,
      job: updated,
    });

    return {
      job: updated,
      membership,
      remainingBeforeApply,
      coveredCents: payable.coveredCents,
      payableCents: payable.payableCents,
      coveredServiceNames: payable.coveredServiceNames,
    };
  }

  private async resolveMembership(
    command: {
      membershipId?: string;
      code?: string;
      phone?: string;
    },
    branchId: string,
  ): Promise<Membership> {
    if (command.membershipId) {
      const membership = await this.memberships.findMembershipById(
        command.membershipId,
      );
      if (!membership || membership.branchId !== branchId) {
        throw new NotFoundError('Membership not found');
      }
      return membership;
    }

    if (command.code?.trim()) {
      const membership = await this.memberships.findMembershipByCode(
        command.code.trim().toUpperCase(),
      );
      if (!membership || membership.branchId !== branchId) {
        throw new NotFoundError('Membership not found');
      }
      return membership;
    }

    if (command.phone?.trim()) {
      const matches = await this.memberships.findActiveByPhone(
        branchId,
        command.phone.trim(),
      );
      const usable = matches.filter(
        (item) => item.isActive && !item.isExpired && item.hasVisitsRemaining,
      );
      if (usable.length === 0) {
        throw new NotFoundError('Membership not found');
      }
      if (usable.length > 1) {
        throw new ValidationError(
          'Multiple memberships found for phone; provide membershipId or code',
        );
      }
      return usable[0];
    }

    throw new ValidationError('membershipId, code, or phone is required');
  }
}
