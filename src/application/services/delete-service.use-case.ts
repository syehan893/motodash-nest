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
export class DeleteServiceUseCase {
  constructor(
    @Inject(SERVICE_REPOSITORY) private readonly services: ServiceRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    serviceId: string,
    actor: { id: string; role: UserRole },
  ): Promise<ServiceCatalogItem> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can manage the service catalog');
    }

    const existing = await this.services.findById(serviceId);
    if (!existing) {
      throw new NotFoundError('Service not found');
    }

    const branch = await this.branches.findById(existing.branchId);
    if (!branch || branch.ownerId !== actor.id) {
      throw new ForbiddenError('You do not own this service branch');
    }

    return this.services.softDeactivate(serviceId);
  }
}
