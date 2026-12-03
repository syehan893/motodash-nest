import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  ValidationError,
} from '../../domain/errors/domain.error';
import { CreateEmployeeUseCase } from './create-employee.use-case';

describe('CreateEmployeeUseCase', () => {
  const employees = {
    createWasher: jest.fn(),
  };
  const users = {
    findByEmail: jest.fn().mockResolvedValue(null),
    findByPhone: jest.fn().mockResolvedValue(null),
  };
  const branches = {
    findById: jest.fn().mockResolvedValue({
      id: 'branch-1',
      isActive: true,
      ownerId: 'owner-1',
    }),
  };
  const passwords = {
    hash: jest.fn().mockResolvedValue('hashed'),
  };

  const useCase = new CreateEmployeeUseCase(
    employees as never,
    users as never,
    branches as never,
    passwords as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('forbids washers', async () => {
    await expect(
      useCase.execute(
        {
          name: 'X',
          password: 'Password123!',
          phone: '+62811',
          branchIds: ['branch-1'],
        },
        { id: 'w1', role: UserRole.WASHER },
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('requires branch assignment', async () => {
    await expect(
      useCase.execute(
        {
          name: 'X',
          password: 'Password123!',
          phone: '+62811',
          branchIds: [],
        },
        { id: 'owner-1', role: UserRole.OWNER },
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('creates washer for owned branches', async () => {
    employees.createWasher.mockResolvedValue({
      user: {
        id: 'w2',
        name: 'New Washer',
        email: null,
        phone: '+62811',
        isActive: true,
        createdAt: new Date(),
      },
      branchIds: ['branch-1'],
      branchNames: ['Central'],
    });

    const result = await useCase.execute(
      {
        name: 'New Washer',
        password: 'Password123!',
        phone: '+62811',
        branchIds: ['branch-1'],
      },
      { id: 'owner-1', role: UserRole.OWNER },
    );

    expect(result.id).toBe('w2');
    expect(passwords.hash).toHaveBeenCalled();
    expect(employees.createWasher).toHaveBeenCalled();
  });
});
