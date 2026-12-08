import { Injectable } from '@nestjs/common';
import { Branch, CreateBranchInput } from '../../domain/entities/branch.entity';
import { BranchRepository } from '../../domain/repositories/branch.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaBranchRepository implements BranchRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Branch | null> {
    const row = await this.prisma.branch.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByOwnerId(ownerId: string): Promise<Branch[]> {
    const rows = await this.prisma.branch.findMany({
      where: { ownerId, isActive: true },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  async findAssignedToUser(userId: string): Promise<Branch[]> {
    const rows = await this.prisma.branchAssignment.findMany({
      where: { userId, branch: { isActive: true } },
      include: { branch: true },
      orderBy: { branch: { name: 'asc' } },
    });
    return rows.map((row) => this.toDomain(row.branch));
  }

  async create(input: CreateBranchInput): Promise<Branch> {
    const row = await this.prisma.branch.create({
      data: {
        name: input.name,
        address: input.address ?? null,
        timezone: input.timezone ?? 'Asia/Jakarta',
        ownerId: input.ownerId,
      },
    });
    return this.toDomain(row);
  }

  async isUserAssigned(userId: string, branchId: string): Promise<boolean> {
    const row = await this.prisma.branchAssignment.findUnique({
      where: { userId_branchId: { userId, branchId } },
    });
    return Boolean(row);
  }

  async assignUser(userId: string, branchId: string): Promise<void> {
    await this.prisma.branchAssignment.upsert({
      where: { userId_branchId: { userId, branchId } },
      create: { userId, branchId },
      update: {},
    });
  }

  private toDomain(row: {
    id: string;
    name: string;
    address: string | null;
    timezone: string;
    isActive: boolean;
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
  }): Branch {
    return new Branch(
      row.id,
      row.name,
      row.address,
      row.timezone,
      row.isActive,
      row.ownerId,
      row.createdAt,
      row.updatedAt,
    );
  }
}
