import { JobStatus } from '../enums/job-status.enum';
import { VehicleType } from '../enums/vehicle-type.enum';

export class JobServiceLine {
  constructor(
    public readonly id: string,
    public readonly serviceId: string,
    public readonly serviceName: string | null,
    public readonly priceCentsSnap: number,
  ) {}
}

export class JobPayment {
  constructor(
    public readonly id: string,
    public readonly method: 'CASH',
    public readonly amountCents: number,
    public readonly paidAt: Date,
    public readonly recordedById: string | null,
  ) {}
}

export class JobStatusEvent {
  constructor(
    public readonly id: string,
    public readonly fromStatus: JobStatus | null,
    public readonly toStatus: JobStatus,
    public readonly changedBy: string | null,
    public readonly createdAt: Date,
  ) {}
}

export class Job {
  constructor(
    public readonly id: string,
    public readonly branchId: string,
    public readonly washerId: string | null,
    public readonly plateNumber: string,
    public readonly vehicleType: VehicleType,
    public readonly customerName: string | null,
    public readonly customerPhone: string | null,
    public readonly notes: string | null,
    public readonly status: JobStatus,
    public readonly queuePosition: number,
    public readonly totalCents: number,
    public readonly payableCents: number,
    public readonly membershipId: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly completedAt: Date | null,
    public readonly services: JobServiceLine[] = [],
    public readonly payment: JobPayment | null = null,
    public readonly statusEvents: JobStatusEvent[] = [],
  ) {}
}

export type CreateJobInput = {
  branchId: string;
  washerId?: string | null;
  plateNumber: string;
  vehicleType: VehicleType;
  customerName?: string | null;
  customerPhone?: string | null;
  notes?: string | null;
  queuePosition: number;
  serviceLines?: Array<{ serviceId: string; priceCentsSnap: number }>;
  totalCents?: number;
  payableCents?: number;
  createdBy: string;
};

export type UpdateJobServicesInput = {
  serviceIds: string[];
  notes?: string | null;
};
