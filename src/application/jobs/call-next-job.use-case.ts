import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import { JobStatus } from '../../domain/enums/job-status.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { NotFoundError } from '../../domain/errors/domain.error';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import {
  JOB_REPOSITORY,
  JobRepository,
} from '../../domain/repositories/job.repository';
import { assertBranchAccess } from '../common/assert-branch-access';
import { JOB_EVENTS, JobEventsPublisher } from './job-events.port';

@Injectable()
export class CallNextJobUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
    @Inject(JOB_EVENTS) private readonly events: JobEventsPublisher,
  ) {}

  async execute(
    branchId: string,
    actor: { id: string; role: UserRole },
  ): Promise<Job> {
    await assertBranchAccess(this.branches, branchId, actor);

    const queue = await this.jobs.listActiveQueue(branchId);
    const next = queue.find((job) => job.status === JobStatus.WAITING);
    if (!next) {
      throw new NotFoundError('No waiting job in the queue');
    }

    const updated = await this.jobs.transitionStatus({
      jobId: next.id,
      fromStatus: next.status,
      toStatus: JobStatus.WASHING,
      changedBy: actor.id,
      washerId: actor.role === UserRole.WASHER ? actor.id : next.washerId,
    });

    const refreshedQueue = await this.jobs.listActiveQueue(branchId);
    this.events.publish({
      type: 'queue.updated',
      branchId,
      queue: refreshedQueue,
    });
    this.events.publish({
      type: 'job.status_changed',
      branchId,
      job: updated,
      fromStatus: JobStatus.WAITING,
      toStatus: JobStatus.WASHING,
    });

    return updated;
  }
}
