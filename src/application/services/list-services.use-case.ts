import { Inject, Injectable } from '@nestjs/common';
import { ServiceCatalogItem } from '../../domain/entities/service.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
} from '../../domain/errors/domain.error';
import {
  BRANCH_REPOSITORY,
  BranchRepository,
} from '../../domain/repositories/branch.repository';
import {
  SERVICE_REPOSITORY,
  ServiceRepository,
} from '../../domain/repositories/service.repository';

@Injectable()
export class ListServicesUseCase {
  constructor(
    @Inject(SERVICE_REPOSITORY) private readonly services: ServiceRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    branchId: string,
    actor: { id: string; role: UserRole },
  ): Promise<ServiceCatalogItem[]> {
    await this.assertBranchAccess(branchId, actor);

    const activeOnly = actor.role === UserRole.WASHER;
    return this.services.findByBranchId(branchId, { activeOnly });
  }

  private async assertBranchAccess(
    branchId: string,
    actor: { id: string; role: UserRole },
  ): Promise<void> {
    const branch = await this.branches.findById(branchId);
    if (!branch || !branch.isActive) {
      throw new NotFoundError('Branch not found');
    }

    if (actor.role === UserRole.OWNER) {
      if (branch.ownerId !== actor.id) {
        throw new ForbiddenError('You do not own this branch');
      }
      return;
    }

    const assigned = await this.branches.isUserAssigned(actor.id, branchId);
    if (!assigned) {
      throw new ForbiddenError('You are not assigned to this branch');
    }
  }
}
