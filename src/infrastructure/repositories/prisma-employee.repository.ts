import { Injectable } from '@nestjs/common';
import { JobStatus, UserRole } from '@prisma/client';
import { User } from '../../domain/entities/user.entity';
import { UserRole as DomainRole } from '../../domain/enums/user-role.enum';
import {
  EmployeeProductivity,
  EmployeeRepository,
  EmployeeWithBranches,
} from '../../domain/repositories/employee.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaEmployeeRepository implements EmployeeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listWashersForOwner(ownerId: string): Promise<EmployeeWithBranches[]> {
    const assignments = await this.prisma.branchAssignment.findMany({
      where: {
        branch: { ownerId, isActive: true },
        user: { role: UserRole.WASHER },
      },
      include: {
        user: true,
        branch: true,
      },
      orderBy: { user: { name: 'asc' } },
    });

    const map = new Map<string, EmployeeWithBranches>();
    for (const row of assignments) {
      const current = map.get(row.userId) ?? {
        user: this.toUser(row.user),
        branchIds: [],
        branchNames: [],
      };
      if (!current.branchIds.includes(row.branchId)) {
        current.branchIds.push(row.branchId);
        current.branchNames.push(row.branch.name);
      }
      map.set(row.userId, current);
    }
    return [...map.values()];
  }

  async findWasherForOwner(
    ownerId: string,
    washerId: string,
  ): Promise<EmployeeWithBranches | null> {
    const list = await this.listWashersForOwner(ownerId);
    return list.find((row) => row.user.id === washerId) ?? null;
  }

  async createWasher(input: {
    name: string;
    email?: string | null;
    phone?: string | null;
    passwordHash: string;
    branchIds: string[];
  }): Promise<EmployeeWithBranches> {
    const row = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email ?? null,
          phone: input.phone ?? null,
          passwordHash: input.passwordHash,
          role: UserRole.WASHER,
        },
      });
      await tx.branchAssignment.createMany({
        data: input.branchIds.map((branchId) => ({
          userId: user.id,
          branchId,
        })),
      });
      const assignments = await tx.branchAssignment.findMany({
        where: { userId: user.id },
        include: { branch: true },
      });
      return { user, assignments };
    });

    return {
      user: this.toUser(row.user),
      branchIds: row.assignments.map((item) => item.branchId),
      branchNames: row.assignments.map((item) => item.branch.name),
    };
  }

  async setActive(washerId: string, isActive: boolean): Promise<User> {
    const row = await this.prisma.user.update({
      where: { id: washerId },
      data: { isActive },
    });
    return this.toUser(row);
  }

  async replaceBranchAssignments(
    washerId: string,
    branchIds: string[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.branchAssignment.deleteMany({ where: { userId: washerId } });
      await tx.branchAssignment.createMany({
        data: branchIds.map((branchId) => ({ userId: washerId, branchId })),
      });
    });
  }

  async getProductivity(
    ownerId: string,
    washerId: string,
    range: { from: Date; to: Date },
  ): Promise<EmployeeProductivity> {
    const washer = await this.prisma.user.findUnique({ where: { id: washerId } });
    const payments = await this.prisma.payment.findMany({
      where: {
        paidAt: { gte: range.from, lt: range.to },
        job: {
          washerId,
          status: JobStatus.COMPLETED,
          branch: { ownerId, isActive: true },
        },
      },
      select: { amountCents: true },
    });

    return {
      washerId,
      washerName: washer?.name ?? 'Unknown',
      jobsCount: payments.length,
      revenueCents: payments.reduce((sum, row) => sum + row.amountCents, 0),
    };
  }

  private toUser(row: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    passwordHash: string;
    role: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): User {
    return new User(
      row.id,
      row.name,
      row.email,
      row.phone,
      row.passwordHash,
      row.role as DomainRole,
      row.isActive,
      row.createdAt,
      row.updatedAt,
    );
  }
}
