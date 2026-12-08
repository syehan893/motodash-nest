import { Inject, Injectable } from '@nestjs/common';
import { ServiceCatalogItem } from '../../domain/entities/service.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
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

export type CreateServiceCommand = {
  branchId: string;
  name: string;
  description?: string | null;
  vehicleType?: VehicleType | null;
  priceCents: number;
  durationMin?: number | null;
};

@Injectable()
export class CreateServiceUseCase {
  constructor(
    @Inject(SERVICE_REPOSITORY) private readonly services: ServiceRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
  ) {}

  async execute(
    command: CreateServiceCommand,
    actor: { id: string; role: UserRole },
  ): Promise<ServiceCatalogItem> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can manage the service catalog');
    }

    if (!command.name?.trim()) {
      throw new ValidationError('Service name is required');
    }
    if (command.priceCents == null || command.priceCents < 0) {
      throw new ValidationError('priceCents must be a non-negative integer');
    }

    const branch = await this.branches.findById(command.branchId);
    if (!branch || !branch.isActive) {
      throw new NotFoundError('Branch not found');
    }
    if (branch.ownerId !== actor.id) {
      throw new ForbiddenError('You do not own this branch');
    }

    return this.services.create({
      branchId: command.branchId,
      name: command.name.trim(),
      description: command.description ?? null,
      vehicleType: command.vehicleType ?? null,
      priceCents: command.priceCents,
      durationMin: command.durationMin ?? null,
    });
  }
}
