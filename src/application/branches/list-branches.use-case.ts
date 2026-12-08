import { Inject, Injectable } from '@nestjs/common';
import { Branch } from '../../domain/entities/branch.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';

@Injectable()
export class ListBranchesUseCase {
  constructor(
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(actor: {
    id: string;
    role: UserRole;
  }): Promise<Branch[]> {
    if (actor.role === UserRole.OWNER) {
      return this.branches.findByOwnerId(actor.id);
    }

    return this.branches.findAssignedToUser(actor.id);
  }
}
