import { Branch } from '../../domain/entities/branch.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { ListBranchesUseCase } from './list-branches.use-case';

describe('ListBranchesUseCase', () => {
  const owned = [
    new Branch(
      'b1',
      'Central',
      null,
      'Asia/Jakarta',
      true,
      'owner-1',
      new Date(),
      new Date(),
    ),
  ];
  const assigned = [
    new Branch(
      'b2',
      'North',
      null,
      'Asia/Jakarta',
      true,
      'owner-1',
      new Date(),
      new Date(),
    ),
  ];

  const branches = {
    findByOwnerId: jest.fn().mockResolvedValue(owned),
    findAssignedToUser: jest.fn().mockResolvedValue(assigned),
  };

  const useCase = new ListBranchesUseCase(branches as never);

  it('returns owned branches for owners', async () => {
    const result = await useCase.execute({
      id: 'owner-1',
      role: UserRole.OWNER,
    });
    expect(result).toEqual(owned);
    expect(branches.findByOwnerId).toHaveBeenCalledWith('owner-1');
  });

  it('returns assigned branches for washers', async () => {
    const result = await useCase.execute({
      id: 'washer-1',
      role: UserRole.WASHER,
    });
    expect(result).toEqual(assigned);
    expect(branches.findAssignedToUser).toHaveBeenCalledWith('washer-1');
  });
});
