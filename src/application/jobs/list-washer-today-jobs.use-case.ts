import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import { JobStatus } from '../../domain/enums/job-status.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { ForbiddenError } from '../../domain/errors/domain.error';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import {
  JOB_REPOSITORY,
  JobRepository,
} from '../../domain/repositories/job.repository';
import { assertBranchAccess } from '../common/assert-branch-access';

@Injectable()
export class ListWasherTodayJobsUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    actor: { id: string; role: UserRole },
    query: { branchId?: string; status?: JobStatus },
  ): Promise<Job[]> {
    if (actor.role !== UserRole.WASHER && actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Insufficient role permissions');
    }

    if (query.branchId) {
      await assertBranchAccess(this.branches, query.branchId, actor);
    }

    const washerId = actor.role === UserRole.WASHER ? actor.id : actor.id;
    // Owners viewing "my today" see jobs they personally handled if any;
    // washers see their own. For owner overview without washer filter,
    // still scope to actor id (personal) unless we expand later.
    return this.jobs.listWasherJobsToday({
      washerId,
      branchId: query.branchId,
      status: query.status,
      timezone: 'Asia/Jakarta',
    });
  }
}
