import { MembershipType } from '../enums/membership-type.enum';

export class MembershipPackage {
  constructor(
    public readonly id: string,
    public readonly ownerId: string,
    public readonly name: string,
    public readonly type: MembershipType,
    public readonly priceCents: number,
    public readonly visitQuota: number | null,
    public readonly durationDays: number | null,
    public readonly isActive: boolean,
    public readonly applicableServiceNames: string[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

export class Membership {
  constructor(
    public readonly id: string,
    public readonly packageId: string,
    public readonly branchId: string,
    public readonly code: string,
    public readonly customerName: string | null,
    public readonly customerPhone: string | null,
    public readonly visitsRemaining: number | null,
    public readonly startsAt: Date,
    public readonly expiresAt: Date | null,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly packageInfo?: MembershipPackage | null,
  ) {}

  get isExpired(): boolean {
    return Boolean(this.expiresAt && this.expiresAt.getTime() <= Date.now());
  }

  get hasVisitsRemaining(): boolean {
    if (this.packageInfo?.type === MembershipType.DURATION_UNLIMITED) {
      return true;
    }
    return (this.visitsRemaining ?? 0) > 0;
  }
}

export type CreateMembershipPackageInput = {
  ownerId: string;
  name: string;
  type: MembershipType;
  priceCents: number;
  visitQuota?: number | null;
  durationDays?: number | null;
  applicableServiceNames: string[];
};

export type UpdateMembershipPackageInput = {
  name?: string;
  priceCents?: number;
  visitQuota?: number | null;
  durationDays?: number | null;
  applicableServiceNames?: string[];
  isActive?: boolean;
};

export type CreateMembershipInput = {
  packageId: string;
  branchId: string;
  code: string;
  customerName?: string | null;
  customerPhone?: string | null;
  visitsRemaining?: number | null;
  expiresAt?: Date | null;
};

export type AdjustMembershipInput = {
  visitsRemaining?: number | null;
  expiresAt?: Date | null;
  isActive?: boolean;
  customerName?: string | null;
  customerPhone?: string | null;
};
