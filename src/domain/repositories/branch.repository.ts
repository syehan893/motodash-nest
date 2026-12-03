import { Branch, CreateBranchInput } from '../entities/branch.entity';

export const BRANCH_REPOSITORY = Symbol('BRANCH_REPOSITORY');

export interface BranchRepository {
  findById(id: string): Promise<Branch | null>;
  findByOwnerId(ownerId: string): Promise<Branch[]>;
  findAssignedToUser(userId: string): Promise<Branch[]>;
  create(input: CreateBranchInput): Promise<Branch>;
  isUserAssigned(userId: string, branchId: string): Promise<boolean>;
  assignUser(userId: string, branchId: string): Promise<void>;
}
