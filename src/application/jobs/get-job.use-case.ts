import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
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

@Injectable()
export class GetJobUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    jobId: string,
    actor: { id: string; role: UserRole },
  ): Promise<Job> {
    const job = await this.jobs.findById(jobId);
    if (!job) {
      throw new NotFoundError('Job not found');
    }
    await assertBranchAccess(this.branches, job.branchId, actor);
    return job;
  }
}
