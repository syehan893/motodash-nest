import { Job } from '../../domain/entities/job.entity';
import { JobStatus } from '../../domain/enums/job-status.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
import { ConflictError } from '../../domain/errors/domain.error';
import {
  CreateWalkInJobUseCase,
  normalizePlate,
} from './create-walk-in-job.use-case';

describe('CreateWalkInJobUseCase', () => {
  const jobs = {
    findActiveByPlate: jest.fn(),
    findCatalogServices: jest.fn(),
    getNextQueuePosition: jest.fn().mockResolvedValue(1),
    createWalkIn: jest.fn(),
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

  const useCase = new CreateWalkInJobUseCase(
    jobs as never,
    branches as never,
    events as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('normalizes plate numbers', () => {
    expect(normalizePlate('  b  1234 xy ')).toBe('B 1234 XY');
  });

  it('rejects duplicate active plates', async () => {
    jobs.findActiveByPlate.mockResolvedValue(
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
      ),
    );

    await expect(
      useCase.execute(
        {
          branchId: 'branch-1',
          plateNumber: 'B 1',
          vehicleType: VehicleType.CAR,
        },
        { id: 'washer-1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});
