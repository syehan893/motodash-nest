import { Injectable } from '@nestjs/common';
import {
  AdjustMembershipInput,
  CreateMembershipInput,
  CreateMembershipPackageInput,
  Membership,
  MembershipPackage,
  UpdateMembershipPackageInput,
} from '../../domain/entities/membership.entity';
import { MembershipType } from '../../domain/enums/membership-type.enum';
import { MembershipRepository } from '../../domain/repositories/membership.repository';
import { PrismaService } from '../prisma/prisma.service';

const packageInclude = {
  applicableServices: true,
} as const;

const membershipInclude = {
  package: { include: packageInclude },
} as const;

@Injectable()
export class PrismaMembershipRepository implements MembershipRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createPackage(
    input: CreateMembershipPackageInput,
  ): Promise<MembershipPackage> {
    const row = await this.prisma.membershipPackage.create({
      data: {
        ownerId: input.ownerId,
        name: input.name,
        type: input.type,
        priceCents: input.priceCents,
        visitQuota: input.visitQuota ?? null,
        durationDays: input.durationDays ?? null,
        applicableServices: {
          create: input.applicableServiceNames.map((serviceName) => ({
            serviceName,
          })),
        },
      },
      include: packageInclude,
    });
    return this.toPackage(row);
  }

  async updatePackage(
    id: string,
    input: UpdateMembershipPackageInput,
  ): Promise<MembershipPackage> {
    const row = await this.prisma.$transaction(async (tx) => {
      if (input.applicableServiceNames) {
        await tx.membershipPackageService.deleteMany({
          where: { packageId: id },
        });
        await tx.membershipPackageService.createMany({
          data: input.applicableServiceNames.map((serviceName) => ({
            packageId: id,
            serviceName,
          })),
        });
      }

      return tx.membershipPackage.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.priceCents !== undefined
            ? { priceCents: input.priceCents }
            : {}),
          ...(input.visitQuota !== undefined
            ? { visitQuota: input.visitQuota }
            : {}),
          ...(input.durationDays !== undefined
            ? { durationDays: input.durationDays }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
        include: packageInclude,
      });
    });
    return this.toPackage(row);
  }

  async findPackageById(id: string): Promise<MembershipPackage | null> {
    const row = await this.prisma.membershipPackage.findUnique({
      where: { id },
      include: packageInclude,
    });
    return row ? this.toPackage(row) : null;
  }

  async listPackagesByOwner(ownerId: string): Promise<MembershipPackage[]> {
    const rows = await this.prisma.membershipPackage.findMany({
      where: { ownerId },
      include: packageInclude,
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => this.toPackage(row));
  }

  async softDeactivatePackage(id: string): Promise<MembershipPackage> {
    const row = await this.prisma.membershipPackage.update({
      where: { id },
      data: { isActive: false },
      include: packageInclude,
    });
    return this.toPackage(row);
  }

  async createMembership(input: CreateMembershipInput): Promise<Membership> {
    const row = await this.prisma.membership.create({
      data: {
        packageId: input.packageId,
        branchId: input.branchId,
        code: input.code,
        customerName: input.customerName ?? null,
        customerPhone: input.customerPhone ?? null,
        visitsRemaining: input.visitsRemaining ?? null,
        expiresAt: input.expiresAt ?? null,
      },
      include: membershipInclude,
    });
    return this.toMembership(row);
  }

  async findMembershipById(id: string): Promise<Membership | null> {
    const row = await this.prisma.membership.findUnique({
      where: { id },
      include: membershipInclude,
    });
    return row ? this.toMembership(row) : null;
  }

  async findMembershipByCode(code: string): Promise<Membership | null> {
    const row = await this.prisma.membership.findUnique({
      where: { code },
      include: membershipInclude,
    });
    return row ? this.toMembership(row) : null;
  }

  async findActiveByPhone(
    branchId: string,
    phone: string,
  ): Promise<Membership[]> {
    const rows = await this.prisma.membership.findMany({
      where: {
        branchId,
        customerPhone: phone,
        isActive: true,
      },
      include: membershipInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.toMembership(row));
  }

  async listActiveMembers(branchId: string): Promise<Membership[]> {
    const rows = await this.prisma.membership.findMany({
      where: { branchId, isActive: true },
      include: membershipInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.toMembership(row));
  }

  async adjustMembership(
    id: string,
    input: AdjustMembershipInput,
  ): Promise<Membership> {
    const row = await this.prisma.membership.update({
      where: { id },
      data: {
        ...(input.visitsRemaining !== undefined
          ? { visitsRemaining: input.visitsRemaining }
          : {}),
        ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.customerName !== undefined
          ? { customerName: input.customerName }
          : {}),
        ...(input.customerPhone !== undefined
          ? { customerPhone: input.customerPhone }
          : {}),
      },
      include: membershipInclude,
    });
    return this.toMembership(row);
  }

  async cancelMembership(id: string): Promise<Membership> {
    const row = await this.prisma.membership.update({
      where: { id },
      data: { isActive: false },
      include: membershipInclude,
    });
    return this.toMembership(row);
  }

  async applyToJob(input: {
    jobId: string;
    membershipId: string;
    payableCents: number;
  }): Promise<void> {
    await this.prisma.job.update({
      where: { id: input.jobId },
      data: {
        membershipId: input.membershipId,
        payableCents: input.payableCents,
      },
    });
  }

  async clearJobMembership(jobId: string, payableCents: number): Promise<void> {
    await this.prisma.job.update({
      where: { id: jobId },
      data: { membershipId: null, payableCents },
    });
  }

  async recordUsageOnComplete(input: {
    membershipId: string;
    jobId: string;
    decrementVisit: boolean;
  }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.membershipUsage.findUnique({
        where: { jobId: input.jobId },
      });
      if (existing) {
        return;
      }

      await tx.membershipUsage.create({
        data: {
          membershipId: input.membershipId,
          jobId: input.jobId,
        },
      });

      if (input.decrementVisit) {
        await tx.membership.updateMany({
          where: {
            id: input.membershipId,
            visitsRemaining: { gt: 0 },
          },
          data: {
            visitsRemaining: { decrement: 1 },
          },
        });
      }
    });
  }

  async hasUsageForJob(jobId: string): Promise<boolean> {
    const row = await this.prisma.membershipUsage.findUnique({
      where: { jobId },
    });
    return Boolean(row);
  }

  private toPackage(row: {
    id: string;
    ownerId: string;
    name: string;
    type: string;
    priceCents: number;
    visitQuota: number | null;
    durationDays: number | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    applicableServices: Array<{ serviceName: string }>;
  }): MembershipPackage {
    return new MembershipPackage(
      row.id,
      row.ownerId,
      row.name,
      row.type as MembershipType,
      row.priceCents,
      row.visitQuota,
      row.durationDays,
      row.isActive,
      row.applicableServices.map((item) => item.serviceName),
      row.createdAt,
      row.updatedAt,
    );
  }

  private toMembership(row: {
    id: string;
    packageId: string;
    branchId: string;
    code: string;
    customerName: string | null;
    customerPhone: string | null;
    visitsRemaining: number | null;
    startsAt: Date;
    expiresAt: Date | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    package: {
      id: string;
      ownerId: string;
      name: string;
      type: string;
      priceCents: number;
      visitQuota: number | null;
      durationDays: number | null;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
      applicableServices: Array<{ serviceName: string }>;
    };
  }): Membership {
    return new Membership(
      row.id,
      row.packageId,
      row.branchId,
      row.code,
      row.customerName,
      row.customerPhone,
      row.visitsRemaining,
      row.startsAt,
      row.expiresAt,
      row.isActive,
      row.createdAt,
      row.updatedAt,
      this.toPackage(row.package),
    );
  }
}
