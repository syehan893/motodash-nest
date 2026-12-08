import { Injectable } from '@nestjs/common';
import {
  CreateServiceInput,
  ServiceCatalogItem,
  UpdateServiceInput,
} from '../../domain/entities/service.entity';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
import { ServiceRepository } from '../../domain/repositories/service.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaServiceRepository implements ServiceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<ServiceCatalogItem | null> {
    const row = await this.prisma.service.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByBranchId(
    branchId: string,
    options?: { activeOnly?: boolean },
  ): Promise<ServiceCatalogItem[]> {
    const rows = await this.prisma.service.findMany({
      where: {
        branchId,
        ...(options?.activeOnly ? { isActive: true } : {}),
      },
      orderBy: [{ name: 'asc' }],
    });
    return rows.map((row) => this.toDomain(row));
  }

  async create(input: CreateServiceInput): Promise<ServiceCatalogItem> {
    const row = await this.prisma.service.create({
      data: {
        branchId: input.branchId,
        name: input.name,
        description: input.description ?? null,
        vehicleType: input.vehicleType ?? null,
        priceCents: input.priceCents,
        durationMin: input.durationMin ?? null,
      },
    });
    return this.toDomain(row);
  }

  async update(
    id: string,
    input: UpdateServiceInput,
  ): Promise<ServiceCatalogItem> {
    const row = await this.prisma.service.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.vehicleType !== undefined
          ? { vehicleType: input.vehicleType }
          : {}),
        ...(input.priceCents !== undefined
          ? { priceCents: input.priceCents }
          : {}),
        ...(input.durationMin !== undefined
          ? { durationMin: input.durationMin }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return this.toDomain(row);
  }

  async softDeactivate(id: string): Promise<ServiceCatalogItem> {
    const row = await this.prisma.service.update({
      where: { id },
      data: { isActive: false },
    });
    return this.toDomain(row);
  }

  private toDomain(row: {
    id: string;
    branchId: string;
    name: string;
    description: string | null;
    vehicleType: string | null;
    priceCents: number;
    durationMin: number | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): ServiceCatalogItem {
    return new ServiceCatalogItem(
      row.id,
      row.branchId,
      row.name,
      row.description,
      row.vehicleType as VehicleType | null,
      row.priceCents,
      row.durationMin,
      row.isActive,
      row.createdAt,
      row.updatedAt,
    );
  }
}
