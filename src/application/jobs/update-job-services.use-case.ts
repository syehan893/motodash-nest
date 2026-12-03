import { Inject, Injectable } from '@nestjs/common';
import { Job, JobServiceLine } from '../../domain/entities/job.entity';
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
import { JOB_EVENTS, JobEventsPublisher } from './job-events.port';

@Injectable()
export class UpdateJobServicesUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(JOB_EVENTS) private readonly events: JobEventsPublisher,
  ) {}

  async execute(
    jobId: string,
    input: { serviceIds: string[]; notes?: string | null },
    actor: { id: string; role: UserRole },
  ): Promise<Job> {
    const job = await this.jobs.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    await assertBranchAccess(this.branches, job.branchId, actor);

    if (TERMINAL_JOB_STATUSES.includes(job.status)) {
      throw new ValidationError('Cannot update services on a terminal job');
    }

    if (!input.serviceIds || input.serviceIds.length === 0) {
      throw new ValidationError('At least one service is required');
    }

    const uniqueIds = [...new Set(input.serviceIds)];
    const catalog = await this.jobs.findCatalogServices(job.branchId, uniqueIds);
    if (catalog.length !== uniqueIds.length) {
      throw new ValidationError(
        'One or more services are invalid for this branch',
      );
    }

    const lines = catalog.map((item) => ({
      serviceId: item.id,
      priceCentsSnap: item.priceCents,
    }));
    const totalCents = lines.reduce((sum, line) => sum + line.priceCentsSnap, 0);

    let payableCents = totalCents;
    if (job.membershipId) {
      const membership = await this.memberships.findMembershipById(
        job.membershipId,
      );
      const names = membership?.packageInfo?.applicableServiceNames ?? [];
      const provisional = catalog.map(
        (item) =>
          new JobServiceLine('tmp', item.id, item.name, item.priceCents),
      );
      payableCents = computePayableCents(provisional, names).payableCents;
    }

    const updated = await this.jobs.updateServices(
      jobId,
      {
        serviceIds: uniqueIds,
        notes: input.notes === undefined ? job.notes : input.notes,
      },
      lines,
      totalCents,
      payableCents,
    );

    this.events.publish({
      type: 'job.updated',
      branchId: job.branchId,
      job: updated,
    });
    const queue = await this.jobs.listActiveQueue(job.branchId);
    this.events.publish({
      type: 'queue.updated',
      branchId: job.branchId,
      queue,
    });

    return updated;
  }
}
