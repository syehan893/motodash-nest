import { Injectable } from '@nestjs/common';
import { JobStatus as PrismaJobStatus, Prisma } from '@prisma/client';
import {
  CreateJobInput,
  Job,
  JobPayment,
  JobServiceLine,
  JobStatusEvent,
  UpdateJobServicesInput,
} from '../../domain/entities/job.entity';
import {
  ACTIVE_JOB_STATUSES,
  JobStatus,
} from '../../domain/enums/job-status.enum';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
import {
  JobRepository,
  JobServiceSnapshot,
} from '../../domain/repositories/job.repository';
import { PrismaService } from '../prisma/prisma.service';

const jobInclude = {
  services: { include: { service: true } },
  payment: true,
  statusEvents: { orderBy: { createdAt: 'asc' as const } },
} satisfies Prisma.JobInclude;

@Injectable()
export class PrismaJobRepository implements JobRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Job | null> {
    const row = await this.prisma.job.findUnique({
      where: { id },
      include: jobInclude,
    });
    return row ? this.toDomain(row) : null;
  }

  async listActiveQueue(branchId: string): Promise<Job[]> {
    const rows = await this.prisma.job.findMany({
      where: {
        branchId,
        status: { in: ACTIVE_JOB_STATUSES as PrismaJobStatus[] },
      },
      include: jobInclude,
      orderBy: [{ queuePosition: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((row) => this.toDomain(row));
  }

  async findActiveByPlate(
    branchId: string,
    plateNumber: string,
  ): Promise<Job | null> {
    const row = await this.prisma.job.findFirst({
      where: {
        branchId,
        plateNumber: { equals: plateNumber, mode: 'insensitive' },
        status: { in: ACTIVE_JOB_STATUSES as PrismaJobStatus[] },
      },
      include: jobInclude,
    });
    return row ? this.toDomain(row) : null;
  }

  async getNextQueuePosition(branchId: string): Promise<number> {
    const agg = await this.prisma.job.aggregate({
      where: {
        branchId,
        status: { in: ACTIVE_JOB_STATUSES as PrismaJobStatus[] },
      },
      _max: { queuePosition: true },
    });
    return (agg._max.queuePosition ?? 0) + 1;
  }

  async createWalkIn(input: CreateJobInput): Promise<Job> {
    const total = input.totalCents ?? 0;
    const row = await this.prisma.job.create({
      data: {
        branchId: input.branchId,
        washerId: input.washerId ?? null,
        plateNumber: input.plateNumber,
        vehicleType: input.vehicleType,
        customerName: input.customerName ?? null,
        customerPhone: input.customerPhone ?? null,
        notes: input.notes ?? null,
        status: JobStatus.WAITING,
        queuePosition: input.queuePosition,
        totalCents: total,
        payableCents: input.payableCents ?? total,
        services: input.serviceLines?.length
          ? {
              create: input.serviceLines.map((line) => ({
                serviceId: line.serviceId,
                priceCentsSnap: line.priceCentsSnap,
              })),
            }
          : undefined,
        statusEvents: {
          create: {
            fromStatus: null,
            toStatus: JobStatus.WAITING,
            changedBy: input.createdBy,
          },
        },
      },
      include: jobInclude,
    });
    return this.toDomain(row);
  }

  async updateServices(
    jobId: string,
    input: UpdateJobServicesInput,
    lines: Array<{ serviceId: string; priceCentsSnap: number }>,
    totalCents: number,
    payableCents: number,
  ): Promise<Job> {
    const row = await this.prisma.$transaction(async (tx) => {
      await tx.jobService.deleteMany({ where: { jobId } });
      return tx.job.update({
        where: { id: jobId },
        data: {
          notes: input.notes ?? null,
          totalCents,
          payableCents,
          services: {
            create: lines.map((line) => ({
              serviceId: line.serviceId,
              priceCentsSnap: line.priceCentsSnap,
            })),
          },
        },
        include: jobInclude,
      });
    });
    return this.toDomain(row);
  }

  async reorderQueue(
    branchId: string,
    orderedJobIds: string[],
  ): Promise<Job[]> {
    await this.prisma.$transaction(
      orderedJobIds.map((jobId, index) =>
        this.prisma.job.updateMany({
          where: {
            id: jobId,
            branchId,
            status: JobStatus.WAITING,
          },
          data: { queuePosition: index + 1 },
        }),
      ),
    );
    return this.listActiveQueue(branchId);
  }

  async transitionStatus(input: {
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
  }): Promise<Job> {
    const row = await this.prisma.$transaction(async (tx) => {
      if (input.payment) {
        await tx.payment.create({
          data: {
            jobId: input.jobId,
            method: 'CASH',
            amountCents: input.payment.amountCents,
            recordedById: input.payment.recordedById,
          },
        });
      }

      return tx.job.update({
        where: { id: input.jobId },
        data: {
          status: input.toStatus,
          ...(input.washerId !== undefined ? { washerId: input.washerId } : {}),
          ...(input.completedAt !== undefined
            ? { completedAt: input.completedAt }
            : {}),
          ...(input.toStatus === JobStatus.COMPLETED ||
          input.toStatus === JobStatus.CANCELLED
            ? { queuePosition: 0 }
            : {}),
          statusEvents: {
            create: {
              fromStatus: input.fromStatus,
              toStatus: input.toStatus,
              changedBy: input.changedBy,
            },
          },
        },
        include: jobInclude,
      });
    });
    return this.toDomain(row);
  }

  async findCatalogServices(
    branchId: string,
    serviceIds: string[],
  ): Promise<JobServiceSnapshot[]> {
    const rows = await this.prisma.service.findMany({
      where: {
        branchId,
        id: { in: serviceIds },
        isActive: true,
      },
    });
    return rows.map((row) => ({
      id: row.id,
      branchId: row.branchId,
      name: row.name,
      priceCents: row.priceCents,
      isActive: row.isActive,
    }));
  }

  async listWasherJobsToday(input: {
    washerId: string;
    branchId?: string;
    status?: JobStatus;
    timezone: string;
  }): Promise<Job[]> {
    const { startUtc, endUtc } = dayBoundsInTimezone(input.timezone);

    const rows = await this.prisma.job.findMany({
      where: {
        washerId: input.washerId,
        ...(input.branchId ? { branchId: input.branchId } : {}),
        ...(input.status ? { status: input.status } : {}),
        createdAt: { gte: startUtc, lt: endUtc },
      },
      include: jobInclude,
      orderBy: [{ createdAt: 'desc' }],
    });
    return rows.map((row) => this.toDomain(row));
  }

  private toDomain(
    row: Prisma.JobGetPayload<{ include: typeof jobInclude }>,
  ): Job {
    return new Job(
      row.id,
      row.branchId,
      row.washerId,
      row.plateNumber,
      row.vehicleType as VehicleType,
      row.customerName,
      row.customerPhone,
      row.notes,
      row.status as JobStatus,
      row.queuePosition,
      row.totalCents,
      row.payableCents,
      row.membershipId,
      row.createdAt,
      row.updatedAt,
      row.completedAt,
      row.services.map(
        (line) =>
          new JobServiceLine(
            line.id,
            line.serviceId,
            line.service?.name ?? null,
            line.priceCentsSnap,
          ),
      ),
      row.payment
        ? new JobPayment(
            row.payment.id,
            'CASH',
            row.payment.amountCents,
            row.payment.paidAt,
            row.payment.recordedById,
          )
        : null,
      row.statusEvents.map(
        (event) =>
          new JobStatusEvent(
            event.id,
            (event.fromStatus as JobStatus | null) ?? null,
            event.toStatus as JobStatus,
            event.changedBy,
            event.createdAt,
          ),
      ),
    );
  }
}

function dayBoundsInTimezone(timezone: string): {
  startUtc: Date;
  endUtc: Date;
} {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const localDate = fmt.format(now);
  const offsetHours = timezone === 'Asia/Jakarta' ? 7 : 7;
  const startUtc = new Date(`${localDate}T00:00:00+0${offsetHours}:00`);
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);
  return { startUtc, endUtc };
}
