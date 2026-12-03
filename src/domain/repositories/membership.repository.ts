import {
  AdjustMembershipInput,
  CreateMembershipInput,
  CreateMembershipPackageInput,
  Membership,
  MembershipPackage,
  UpdateMembershipPackageInput,
} from '../entities/membership.entity';

export const MEMBERSHIP_REPOSITORY = Symbol('MEMBERSHIP_REPOSITORY');

export interface MembershipRepository {
  createPackage(input: CreateMembershipPackageInput): Promise<MembershipPackage>;
  updatePackage(
    id: string,
    input: UpdateMembershipPackageInput,
  ): Promise<MembershipPackage>;
  findPackageById(id: string): Promise<MembershipPackage | null>;
  listPackagesByOwner(ownerId: string): Promise<MembershipPackage[]>;
  softDeactivatePackage(id: string): Promise<MembershipPackage>;

  createMembership(input: CreateMembershipInput): Promise<Membership>;
  findMembershipById(id: string): Promise<Membership | null>;
  findMembershipByCode(code: string): Promise<Membership | null>;
  findActiveByPhone(
    branchId: string,
    phone: string,
  ): Promise<Membership[]>;
  listActiveMembers(branchId: string): Promise<Membership[]>;
  adjustMembership(
    id: string,
    input: AdjustMembershipInput,
  ): Promise<Membership>;
  cancelMembership(id: string): Promise<Membership>;

  applyToJob(input: {
    jobId: string;
    membershipId: string;
    payableCents: number;
  }): Promise<void>;
  clearJobMembership(jobId: string, payableCents: number): Promise<void>;
  recordUsageOnComplete(input: {
    membershipId: string;
    jobId: string;
    decrementVisit: boolean;
  }): Promise<void>;
  hasUsageForJob(jobId: string): Promise<boolean>;
}
