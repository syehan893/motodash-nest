import { Job, JobServiceLine } from '../../domain/entities/job.entity';
import { JobStatus } from '../../domain/enums/job-status.enum';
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
  const events = { publish: jest.fn() };

  const useCase = new UpdateJobStatusUseCase(
    jobs as never,
    branches as never,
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

  it('rejects complete without services', async () => {
    jobs.findById.mockResolvedValue(makeJob({ services: [] }));
    await expect(
      useCase.execute(
        {
          jobId: 'job-1',
          toStatus: JobStatus.COMPLETED,
          paidAmountCents: 35000,
        },
        { id: 'washer-1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('completes with cash payment and emits events', async () => {
    const ready = makeJob();
    const completed = makeJob({ status: JobStatus.COMPLETED });
    jobs.findById.mockResolvedValue(ready);
    jobs.transitionStatus.mockResolvedValue(completed);

    const result = await useCase.execute(
      {
        jobId: 'job-1',
        toStatus: JobStatus.COMPLETED,
        paidAmountCents: 35000,
      },
      { id: 'washer-1', role: UserRole.WASHER },
    );

    expect(result.status).toBe(JobStatus.COMPLETED);
    expect(jobs.transitionStatus).toHaveBeenCalledWith(
      expect.objectContaining({
        toStatus: JobStatus.COMPLETED,
        payment: {
          amountCents: 35000,
          recordedById: 'washer-1',
        },
      }),
    );
    expect(events.publish).toHaveBeenCalled();
  });

  it('rejects invalid transitions', async () => {
    jobs.findById.mockResolvedValue(makeJob({ status: JobStatus.WAITING }));
    await expect(
      useCase.execute(
        { jobId: 'job-1', toStatus: JobStatus.READY },
        { id: 'washer-1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
