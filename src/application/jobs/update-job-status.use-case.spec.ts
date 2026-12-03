import { Job, JobServiceLine } from '../../domain/entities/job.entity';
import {
  Membership,
  MembershipPackage,
} from '../../domain/entities/membership.entity';
import { JobStatus } from '../../domain/enums/job-status.enum';
import { MembershipType } from '../../domain/enums/membership-type.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
import {
  NotFoundError,
  ValidationError,
} from '../../domain/errors/domain.error';
import { UpdateJobStatusUseCase } from './update-job-status.use-case';

function makeJob(options?: {
  status?: JobStatus;
  services?: JobServiceLine[];
  membershipId?: string | null;
  payableCents?: number;
}): Job {
  return new Job(
    'job-1',
    'branch-1',
    'washer-1',
    'B 1 ABC',
    VehicleType.CAR,
    null,
    null,
    null,
    options?.status ?? JobStatus.READY,
    1,
    35000,
    options?.payableCents ?? 35000,
    options?.membershipId ?? null,
    new Date(),
    new Date(),
    null,
    options?.services ?? [
      new JobServiceLine('line-1', 'svc-1', 'Basic Car Wash', 35000),
    ],
    null,
    [],
  );
}

describe('UpdateJobStatusUseCase', () => {
  const jobs = {
    findById: jest.fn(),
    transitionStatus: jest.fn(),
    listActiveQueue: jest.fn().mockResolvedValue([]),
  };
  const branches = {
    findById: jest.fn().mockResolvedValue({
      id: 'branch-1',
      isActive: true,
      ownerId: 'owner-1',
    }),
    isUserAssigned: jest.fn().mockResolvedValue(true),
  };
  const memberships = {
    findMembershipById: jest.fn(),
    recordUsageOnComplete: jest.fn(),
  };
  const events = { publish: jest.fn() };

  const useCase = new UpdateJobStatusUseCase(
    jobs as never,
    branches as never,
    memberships as never,
    events as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects unknown jobs', async () => {
    jobs.findById.mockResolvedValue(null);
    await expect(
      useCase.execute(
        { jobId: 'missing', toStatus: JobStatus.COMPLETED, paidAmountCents: 1 },
        { id: 'washer-1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('requires cash payment when completing', async () => {
    jobs.findById.mockResolvedValue(makeJob());
    await expect(
      useCase.execute(
        { jobId: 'job-1', toStatus: JobStatus.COMPLETED },
        { id: 'washer-1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('deducts membership usage only on completed', async () => {
    const ready = makeJob({ membershipId: 'mem-1', payableCents: 0 });
    const completed = makeJob({
      status: JobStatus.COMPLETED,
      membershipId: 'mem-1',
      payableCents: 0,
    });
    jobs.findById.mockResolvedValueOnce(ready).mockResolvedValueOnce(completed);
    jobs.transitionStatus.mockResolvedValue(completed);
    memberships.findMembershipById.mockResolvedValue(
      new Membership(
        'mem-1',
        'pkg-1',
        'branch-1',
        'MD-1',
        null,
        null,
        3,
        new Date(),
        null,
        true,
        new Date(),
        new Date(),
        new MembershipPackage(
          'pkg-1',
          'owner-1',
          '5 Wash',
          MembershipType.VISIT_BASED,
          1,
          5,
          null,
          true,
          [],
          new Date(),
          new Date(),
        ),
      ),
    );

    await useCase.execute(
      { jobId: 'job-1', toStatus: JobStatus.COMPLETED, paidAmountCents: 0 },
      { id: 'washer-1', role: UserRole.WASHER },
    );

    expect(memberships.recordUsageOnComplete).toHaveBeenCalledWith({
      membershipId: 'mem-1',
      jobId: 'job-1',
      decrementVisit: true,
    });
  });
});
