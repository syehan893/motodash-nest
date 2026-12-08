import { VehicleType } from '../enums/vehicle-type.enum';

export class ServiceCatalogItem {
  constructor(
    public readonly id: string,
    public readonly branchId: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly vehicleType: VehicleType | null,
    public readonly priceCents: number,
    public readonly durationMin: number | null,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

export type CreateServiceInput = {
  branchId: string;
  name: string;
  description?: string | null;
  vehicleType?: VehicleType | null;
  priceCents: number;
  durationMin?: number | null;
};

export type UpdateServiceInput = {
  name?: string;
  description?: string | null;
  vehicleType?: VehicleType | null;
  priceCents?: number;
  durationMin?: number | null;
  isActive?: boolean;
};
