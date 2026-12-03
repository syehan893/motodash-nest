import { Inject, Injectable } from '@nestjs/common';
import {
  ServiceCatalogItem,
  UpdateServiceInput,
} from '../../domain/entities/service.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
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
export class UpdateServiceUseCase {
  constructor(
    @Inject(SERVICE_REPOSITORY) private readonly services: ServiceRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    serviceId: string,
    input: UpdateServiceInput,
    actor: { id: string; role: UserRole },
  ): Promise<ServiceCatalogItem> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can manage the service catalog');
    }

    if (input.priceCents != null && input.priceCents < 0) {
      throw new ValidationError('priceCents must be a non-negative integer');
    }

    const existing = await this.services.findById(serviceId);
    if (!existing) {
      throw new NotFoundError('Service not found');
    }

    const branch = await this.branches.findById(existing.branchId);
    if (!branch || branch.ownerId !== actor.id) {
      throw new ForbiddenError('You do not own this service branch');
    }

    return this.services.update(serviceId, {
      ...input,
      name: input.name?.trim(),
    });
  }
}
