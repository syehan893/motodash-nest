export const ANALYTICS_REPOSITORY = Symbol('ANALYTICS_REPOSITORY');

export type DateRange = {
  from: Date;
  to: Date;
};

export type BranchDashboardStats = {
  branchId: string;
  branchName: string;
  revenueCents: number;
  jobsCount: number;
  activeQueueLength: number;
};

export type RevenueByBranchRow = {
  branchId: string;
  branchName: string;
  revenueCents: number;
  jobsCount: number;
};

export type RevenueByServiceRow = {
  serviceName: string;
  revenueCents: number;
  count: number;
};

export type JobsByWasherRow = {
  washerId: string | null;
  washerName: string | null;
  jobsCount: number;
  revenueCents: number;
};

export type AccountingExportRow = {
  date: string;
  branchName: string;
  plateNumber: string;
  services: string;
  totalCents: number;
  paymentMethod: string;
  washerName: string | null;
};

export interface AnalyticsRepository {
  getOwnerBranchIds(ownerId: string): Promise<string[]>;
  getDashboardStats(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<BranchDashboardStats[]>;
  getRevenueByBranch(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<RevenueByBranchRow[]>;
  getRevenueByService(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<RevenueByServiceRow[]>;
  getJobsByWasher(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<JobsByWasherRow[]>;
  getCompletedJobsSummary(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<{ totalRevenueCents: number; totalJobs: number }>;
  getAccountingRows(
    ownerId: string,
    range: DateRange,
    branchId?: string,
  ): Promise<AccountingExportRow[]>;
}
