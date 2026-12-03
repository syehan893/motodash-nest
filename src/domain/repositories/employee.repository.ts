import { User } from '../entities/user.entity';

export const EMPLOYEE_REPOSITORY = Symbol('EMPLOYEE_REPOSITORY');

export type EmployeeWithBranches = {
  user: User;
  branchIds: string[];
  branchNames: string[];
};

export type EmployeeProductivity = {
  washerId: string;
  washerName: string;
  jobsCount: number;
  revenueCents: number;
};

export interface EmployeeRepository {
  listWashersForOwner(ownerId: string): Promise<EmployeeWithBranches[]>;
  findWasherForOwner(
    ownerId: string,
    washerId: string,
  ): Promise<EmployeeWithBranches | null>;
  createWasher(input: {
    name: string;
    email?: string | null;
    phone?: string | null;
    passwordHash: string;
    branchIds: string[];
  }): Promise<EmployeeWithBranches>;
  setActive(washerId: string, isActive: boolean): Promise<User>;
  replaceBranchAssignments(
    washerId: string,
    branchIds: string[],
  ): Promise<void>;
  getProductivity(
    ownerId: string,
    washerId: string,
    range: { from: Date; to: Date },
  ): Promise<EmployeeProductivity>;
}
