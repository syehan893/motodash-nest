import { Injectable } from '@nestjs/common';
import { JobStatus, Prisma } from '@prisma/client';
import {
  ACTIVE_JOB_STATUSES,
} from '../../domain/enums/job-status.enum';
import {
  AccountingExportRow,
  AnalyticsRepository,
  BranchDashboardStats,
  DateRange,
  JobsByWasherRow,
  RevenueByBranchRow,
  RevenueByServiceRow,
} from '../../domain/repositories/analytics.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOwnerBranchIds(ownerId: string): Promise<string[]> {
    const rows = await this.prisma.branch.findMany({
      where: { ownerId, isActive: true },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  async getDashboardStats(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<BranchDashboardStats[]> {
    const branches = await this.prisma.branch.findMany({
      where: {
        ownerId,
        isActive: true,
        ...(branchId ? { id: branchId } : {}),
      },
      orderBy: { name: 'asc' },
    });

    const result: BranchDashboardStats[] = [];
    for (const branch of branches) {
      const [payments, activeQueueLength] = await Promise.all([
        this.prisma.payment.findMany({
          where: {
            paidAt: { gte: range.from, lt: range.to },
            job: {
              branchId: branch.id,
              status: JobStatus.COMPLETED,
            },
          },
          select: { amountCents: true },
        }),
        this.prisma.job.count({
          where: {
            branchId: branch.id,
            status: { in: ACTIVE_JOB_STATUSES as JobStatus[] },
          },
        }),
      ]);

      result.push({
        branchId: branch.id,
        branchName: branch.name,
        revenueCents: payments.reduce((sum, row) => sum + row.amountCents, 0),
        jobsCount: payments.length,
        activeQueueLength,
      });
    }
    return result;
  }

  async getRevenueByBranch(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<RevenueByBranchRow[]> {
    const payments = await this.prisma.payment.findMany({
      where: this.paymentWhere(ownerId, range, branchId),
      select: {
        amountCents: true,
        job: { select: { branchId: true, branch: { select: { name: true } } } },
      },
    });

    const map = new Map<string, RevenueByBranchRow>();
    for (const payment of payments) {
      const id = payment.job.branchId;
      const current = map.get(id) ?? {
        branchId: id,
        branchName: payment.job.branch.name,
        revenueCents: 0,
        jobsCount: 0,
      };
      current.revenueCents += payment.amountCents;
      current.jobsCount += 1;
      map.set(id, current);
    }
    return [...map.values()].sort((a, b) =>
      a.branchName.localeCompare(b.branchName),
    );
  }

  async getRevenueByService(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<RevenueByServiceRow[]> {
    const lines = await this.prisma.jobService.findMany({
      where: {
        job: {
          status: JobStatus.COMPLETED,
          completedAt: { gte: range.from, lt: range.to },
          branch: { ownerId, isActive: true },
          ...(branchId ? { branchId } : {}),
        },
      },
      select: {
        priceCentsSnap: true,
        service: { select: { name: true } },
      },
    });

    const map = new Map<string, RevenueByServiceRow>();
    for (const line of lines) {
      const name = line.service.name;
      const current = map.get(name) ?? {
        serviceName: name,
        revenueCents: 0,
        count: 0,
      };
      current.revenueCents += line.priceCentsSnap;
      current.count += 1;
      map.set(name, current);
    }
    return [...map.values()].sort((a, b) => b.revenueCents - a.revenueCents);
  }

  async getJobsByWasher(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<JobsByWasherRow[]> {
    const payments = await this.prisma.payment.findMany({
      where: this.paymentWhere(ownerId, range, branchId),
      select: {
        amountCents: true,
        job: {
          select: {
            washerId: true,
            washer: { select: { name: true } },
          },
        },
      },
    });

    const map = new Map<string, JobsByWasherRow>();
    for (const payment of payments) {
      const key = payment.job.washerId ?? 'unassigned';
      const current = map.get(key) ?? {
        washerId: payment.job.washerId,
        washerName: payment.job.washer?.name ?? null,
        jobsCount: 0,
        revenueCents: 0,
      };
      current.jobsCount += 1;
      current.revenueCents += payment.amountCents;
      map.set(key, current);
    }
    return [...map.values()].sort((a, b) => b.revenueCents - a.revenueCents);
  }

  async getCompletedJobsSummary(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<{ totalRevenueCents: number; totalJobs: number }> {
    const agg = await this.prisma.payment.aggregate({
      where: this.paymentWhere(ownerId, range, branchId),
      _sum: { amountCents: true },
      _count: { _all: true },
    });
    return {
      totalRevenueCents: agg._sum.amountCents ?? 0,
      totalJobs: agg._count._all,
    };
  }

  async getAccountingRows(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<AccountingExportRow[]> {
    const payments = await this.prisma.payment.findMany({
      where: this.paymentWhere(ownerId, range, branchId),
      orderBy: { paidAt: 'asc' },
      select: {
        amountCents: true,
        method: true,
        paidAt: true,
        job: {
          select: {
            plateNumber: true,
            branch: { select: { name: true } },
            washer: { select: { name: true } },
            services: {
              select: { service: { select: { name: true } } },
            },
          },
        },
      },
    });

    return payments.map((payment) => ({
      date: payment.paidAt.toISOString(),
      branchName: payment.job.branch.name,
      plateNumber: payment.job.plateNumber,
      services: payment.job.services.map((line) => line.service.name).join('; '),
      totalCents: payment.amountCents,
      paymentMethod: payment.method,
      washerName: payment.job.washer?.name ?? null,
    }));
  }

  private paymentWhere(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Prisma.PaymentWhereInput {
    return {
      paidAt: { gte: range.from, lt: range.to },
      job: {
        status: JobStatus.COMPLETED,
        branch: { ownerId, isActive: true },
        ...(branchId ? { branchId } : {}),
      },
    };
  }
}
