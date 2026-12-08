import { Job, JobServiceLine } from '../../domain/entities/job.entity';
import {
  Membership,
  MembershipPackage,
} from '../../domain/entities/membership.entity';
import { JobStatus } from '../../domain/enums/job-status.enum';
import { MembershipType } from '../../domain/enums/membership-type.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
import { ValidationError } from '../../domain/errors/domain.error';
import { ApplyMembershipToJobUseCase } from './apply-membership-to-job.use-case';

describe('ApplyMembershipToJobUseCase', () => {
  const pkg = new MembershipPackage(
    'pkg-1',
    'owner-1',
    '5-Wash',
    MembershipType.VISIT_BASED,
    150000,
    5,
    null,
    true,
    ['Basic Car Wash'],
    new Date(),
    new Date(),
  );
  const membership = new Membership(
    'mem-1',
    'pkg-1',
    'branch-1',
    'MD-TEST01',
    'Customer',
    '+62812111',
    5,
    new Date(),
    null,
    true,
    new Date(),
    new Date(),
    pkg,
  );
  const job = new Job(
    'job-1',
    'branch-1',
    'washer-1',
    'B 1',
    VehicleType.CAR,
    null,
    null,
    null,
    JobStatus.WAITING,
    1,
    135000,
    135000,
    null,
    new Date(),
    new Date(),
    null,
    [
      new JobServiceLine('l1', 's1', 'Basic Car Wash', 35000),
      new JobServiceLine('l2', 's2', 'Wax Coating', 100000),
    ],
  );

  const jobs = {
    findById: jest.fn(),
  };
  const memberships = {
    findMembershipById: jest.fn(),
    applyToJob: jest.fn(),
  };
  const branches = {
    findById: jest.fn().mockResolvedValue({
      id: 'branch-1',
      isActive: true,
      ownerId: 'owner-1',
    }),
    isUserAssigned: jest.fn().mockResolvedValue(true),
  };
  const events = { publish: jest.fn() };

  const useCase = new ApplyMembershipToJobUseCase(
    jobs as never,
    memberships as never,
    branches as never,
    events as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects apply when job has no services', async () => {
    jobs.findById.mockResolvedValue(
      new Job(
        'job-1',
        'branch-1',
        null,
        'B 1',
        VehicleType.CAR,
        null,
        null,
        null,
        JobStatus.WAITING,
        1,
        0,
        0,
        null,
        new Date(),
        new Date(),
        null,
        [],
      ),
    );

    await expect(
      useCase.execute(
        { jobId: 'job-1', membershipId: 'mem-1' },
        { id: 'washer-1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('applies membership and adjusts payable', async () => {
    jobs.findById
      .mockResolvedValueOnce(job)
      .mockResolvedValueOnce(
        new Job(
          'job-1',
          'branch-1',
          'washer-1',
          'B 1',
          VehicleType.CAR,
          null,
          null,
          null,
          JobStatus.WAITING,
          1,
          135000,
          100000,
          'mem-1',
          new Date(),
          new Date(),
          null,
          job.services,
        ),
      );
    memberships.findMembershipById.mockResolvedValue(membership);

    const result = await useCase.execute(
      { jobId: 'job-1', membershipId: 'mem-1' },
      { id: 'washer-1', role: UserRole.WASHER },
    );

    expect(result.remainingBeforeApply.visitsRemaining).toBe(5);
    expect(result.payableCents).toBe(100000);
    expect(result.coveredCents).toBe(35000);
    expect(memberships.applyToJob).toHaveBeenCalledWith({
      jobId: 'job-1',
      membershipId: 'mem-1',
      payableCents: 100000,
    });
  });
});
