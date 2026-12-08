import { Branch } from '../../domain/entities/branch.entity';
import { ServiceCatalogItem } from '../../domain/entities/service.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { VehicleType } from '../../domain/enums/vehicle-type.enum';
import {
  ForbiddenError,
  ValidationError,
} from '../../domain/errors/domain.error';
import { CreateServiceUseCase } from './create-service.use-case';

describe('CreateServiceUseCase', () => {
  const branch = new Branch(
    'branch-1',
    'Motodash Central',
    null,
    'Asia/Jakarta',
    true,
    'owner-1',
    new Date(),
    new Date(),
  );

  const services = {
    create: jest.fn(),
  };
  const branches = {
    findById: jest.fn(),
  };

  const useCase = new CreateServiceUseCase(
    services as never,
    branches as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('forbids washers from creating services', async () => {
    await expect(
      useCase.execute(
        {
          branchId: 'branch-1',
          name: 'Wax',
          priceCents: 10000,
        },
        { id: 'washer-1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('validates price', async () => {
    await expect(
      useCase.execute(
        {
          branchId: 'branch-1',
          name: 'Wax',
          priceCents: -1,
        },
        { id: 'owner-1', role: UserRole.OWNER },
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('creates a service for owning branch', async () => {
    branches.findById.mockResolvedValue(branch);
    const created = new ServiceCatalogItem(
      'svc-1',
      'branch-1',
      'Wax Coating',
      null,
      VehicleType.CAR,
      100000,
      40,
      true,
      new Date(),
      new Date(),
    );
    services.create.mockResolvedValue(created);

    const result = await useCase.execute(
      {
        branchId: 'branch-1',
        name: 'Wax Coating',
        vehicleType: VehicleType.CAR,
        priceCents: 100000,
        durationMin: 40,
      },
      { id: 'owner-1', role: UserRole.OWNER },
    );

    expect(result.id).toBe('svc-1');
    expect(services.create).toHaveBeenCalled();
  });
});
