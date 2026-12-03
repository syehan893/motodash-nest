import {
  CreateJobInput,
  Job,
  UpdateJobServicesInput,
} from '../entities/job.entity';
import { JobStatus } from '../enums/job-status.enum';

export const JOB_REPOSITORY = Symbol('JOB_REPOSITORY');

export type JobServiceSnapshot = {
  id: string;
  branchId: string;
  name: string;
  priceCents: number;
  isActive: boolean;
};

export interface JobRepository {
  findById(id: string): Promise<Job | null>;
  listActiveQueue(branchId: string): Promise<Job[]>;
  findActiveByPlate(branchId: string, plateNumber: string): Promise<Job | null>;
  getNextQueuePosition(branchId: string): Promise<number>;
  createWalkIn(input: CreateJobInput): Promise<Job>;
  updateServices(
    jobId: string,
    input: UpdateJobServicesInput,
    lines: Array<{ serviceId: string; priceCentsSnap: number }>,
    totalCents: number,
    payableCents: number,
  ): Promise<Job>;
  reorderQueue(branchId: string, orderedJobIds: string[]): Promise<Job[]>;
  transitionStatus(input: {
    jobId: string;
    fromStatus: JobStatus;
    toStatus: JobStatus;
    changedBy: string;
    washerId?: string | null;
    completedAt?: Date | null;
    payment?: {
      amountCents: number;
      recordedById: string;
    };
  }): Promise<Job>;
  findCatalogServices(
    branchId: string,
    serviceIds: string[],
  ): Promise<JobServiceSnapshot[]>;
  listWasherJobsToday(input: {
    washerId: string;
    branchId?: string;
    status?: JobStatus;
    timezone: string;
  }): Promise<Job[]>;
}
