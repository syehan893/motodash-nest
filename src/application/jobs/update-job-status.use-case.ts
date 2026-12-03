import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import {
  JobStatus,
  canTransitionJobStatus,
} from '../../domain/enums/job-status.enum';
import { MembershipType } from '../../domain/enums/membership-type.enum';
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
  JOB_REPOSITORY,
  JobRepository,
} from '../../domain/repositories/job.repository';
import {
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';
import { assertBranchAccess } from '../common/assert-branch-access';
import { JOB_EVENTS, JobEventsPublisher } from './job-events.port';

export type UpdateJobStatusCommand = {
  jobId: string;
  toStatus: JobStatus;
  paidAmountCents?: number;
};

@Injectable()
export class UpdateJobStatusUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
    @Inject(JOB_EVENTS) private readonly events: JobEventsPublisher,
  ) {}

  async execute(
    command: UpdateJobStatusCommand,
    actor: { id: string; role: UserRole },
  ): Promise<Job> {
    const job = await this.jobs.findById(command.jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    await assertBranchAccess(this.branches, job.branchId, actor);

    if (!canTransitionJobStatus(job.status, command.toStatus)) {
      throw new ValidationError(
        `Invalid status transition from ${job.status} to ${command.toStatus}`,
        'INVALID_STATUS_TRANSITION',
      );
    }

    let payment:
      | {
          amountCents: number;
          recordedById: string;
        }
      | undefined;

    if (command.toStatus === JobStatus.COMPLETED) {
      if (job.services.length === 0) {
        throw new ValidationError(
          'At least one service is required before completing a job',
        );
      }
      if (
        command.paidAmountCents == null ||
        !Number.isInteger(command.paidAmountCents) ||
        command.paidAmountCents < 0
      ) {
        throw new ValidationError(
          'paidAmountCents is required to complete a job with cash payment',
        );
      }
      payment = {
        amountCents: command.paidAmountCents,
        recordedById: actor.id,
      };
    }

    const updated = await this.jobs.transitionStatus({
      jobId: job.id,
      fromStatus: job.status,
      toStatus: command.toStatus,
      changedBy: actor.id,
      washerId:
        actor.role === UserRole.WASHER && !job.washerId ? actor.id : undefined,
      completedAt:
        command.toStatus === JobStatus.COMPLETED ? new Date() : undefined,
      payment,
    });

    if (command.toStatus === JobStatus.COMPLETED && job.membershipId) {
      const membership = await this.memberships.findMembershipById(
        job.membershipId,
      );
      if (membership) {
        await this.memberships.recordUsageOnComplete({
          membershipId: membership.id,
          jobId: job.id,
          decrementVisit:
            membership.packageInfo?.type === MembershipType.VISIT_BASED,
        });
      }
    }

    const refreshed = (await this.jobs.findById(job.id)) ?? updated;

    this.events.publish({
      type: 'job.status_changed',
      branchId: job.branchId,
      job: refreshed,
      fromStatus: job.status,
      toStatus: command.toStatus,
    });

    const queue = await this.jobs.listActiveQueue(job.branchId);
    this.events.publish({
      type: 'queue.updated',
      branchId: job.branchId,
      queue,
    });

    return refreshed;
  }
}
