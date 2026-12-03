import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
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
export class ListActiveQueueUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    branchId: string,
    actor: { id: string; role: UserRole },
  ): Promise<Job[]> {
    await assertBranchAccess(this.branches, branchId, actor);
    return this.jobs.listActiveQueue(branchId);
  }
}
