import { Inject, Injectable } from '@nestjs/common';
import { Job } from '../../domain/entities/job.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
import {
  ConflictError,
  ValidationError,
} from '../../domain/errors/domain.error';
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

export type CreateWalkInCommand = {
  branchId: string;
  plateNumber: string;
  vehicleType: VehicleType;
  customerName?: string | null;
  customerPhone?: string | null;
  notes?: string | null;
  serviceIds?: string[];
};

@Injectable()
export class CreateWalkInJobUseCase {
  constructor(
    @Inject(JOB_REPOSITORY) private readonly jobs: JobRepository,
    @Inject(BRANCH_REPOSITORY) private readonly branches: BranchRepository,
    @Inject(JOB_EVENTS) private readonly events: JobEventsPublisher,
  ) {}

  async execute(
    command: CreateWalkInCommand,
    actor: { id: string; role: UserRole },
  ): Promise<Job> {
    await assertBranchAccess(this.branches, command.branchId, actor);

    const plate = normalizePlate(command.plateNumber);
    if (!plate) {
      throw new ValidationError('Plate number is required');
    }
    if (!command.vehicleType) {
      throw new ValidationError('Vehicle type is required');
    }

    const existing = await this.jobs.findActiveByPlate(command.branchId, plate);
    if (existing) {
      throw new ConflictError(
        'Plate number already exists in the active queue',
        'PLATE_IN_ACTIVE_QUEUE',
      );
    }

    let serviceLines: Array<{ serviceId: string; priceCentsSnap: number }> = [];
    let totalCents = 0;
    if (command.serviceIds?.length) {
      const catalog = await this.jobs.findCatalogServices(
        command.branchId,
        command.serviceIds,
      );
      if (catalog.length !== new Set(command.serviceIds).size) {
        throw new ValidationError(
          'One or more services are invalid for this branch',
        );
      }
      serviceLines = catalog.map((item) => ({
        serviceId: item.id,
        priceCentsSnap: item.priceCents,
      }));
      totalCents = serviceLines.reduce((sum, line) => sum + line.priceCentsSnap, 0);
    }

    const queuePosition = await this.jobs.getNextQueuePosition(command.branchId);
    const job = await this.jobs.createWalkIn({
      branchId: command.branchId,
      washerId: actor.role === UserRole.WASHER ? actor.id : null,
      plateNumber: plate,
      vehicleType: command.vehicleType,
      customerName: command.customerName?.trim() || null,
      customerPhone: command.customerPhone?.trim() || null,
      notes: command.notes?.trim() || null,
      queuePosition,
      serviceLines,
      totalCents,
      createdBy: actor.id,
    });

    const queue = await this.jobs.listActiveQueue(command.branchId);
    this.events.publish({
      type: 'queue.updated',
      branchId: command.branchId,
      queue,
    });
    this.events.publish({
      type: 'job.updated',
      branchId: command.branchId,
      job,
    });

    return job;
  }
}

export function normalizePlate(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, ' ');
}
