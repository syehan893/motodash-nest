import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import { JobStatus } from '../../domain/enums/job-status.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { ValidationError } from '../../domain/errors/domain.error';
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
export class ReorderQueueUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
    @Inject(JOB_EVENTS) private readonly events: JobEventsPublisher,
  ) {}

  async execute(
    branchId: string,
    orderedJobIds: string[],
    actor: { id: string; role: UserRole },
  ): Promise<Job[]> {
    await assertBranchAccess(this.branches, branchId, actor);

    if (!orderedJobIds?.length) {
      throw new ValidationError('orderedJobIds is required');
    }
    if (new Set(orderedJobIds).size !== orderedJobIds.length) {
      throw new ValidationError('orderedJobIds must be unique');
    }

    const current = await this.jobs.listActiveQueue(branchId);
    const waiting = current.filter((job) => job.status === JobStatus.WAITING);
    const waitingIds = waiting.map((job) => job.id).sort();
    const provided = [...orderedJobIds].sort();

    if (
      waitingIds.length !== provided.length ||
      waitingIds.some((id, index) => id !== provided[index])
    ) {
      throw new ValidationError(
        'orderedJobIds must include every WAITING job exactly once',
      );
    }

    const queue = await this.jobs.reorderQueue(branchId, orderedJobIds);
    this.events.publish({ type: 'queue.updated', branchId, queue });
    return queue;
  }
}
