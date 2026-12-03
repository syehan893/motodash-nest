import { UnauthorizedError, ValidationError } from '../../domain/errors/domain.error';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { LoginUseCase } from './login.use-case';

describe('LoginUseCase', () => {
  const user = new User(
    'user-1',
    'Owner Demo',
    'owner@motodash.local',
    '+628111000001',
    'hashed',
    UserRole.OWNER,
    true,
    new Date(),
    new Date(),
  );

  const users = {
    findByEmailOrPhone: jest.fn(),
  };
  const passwords = {
    compare: jest.fn(),
  };
  const tokens = {
    issueTokens: jest.fn(),
    hashRefreshToken: jest.fn(),
    getRefreshExpiresAt: jest.fn(),
  };
  const refreshTokens = {
    create: jest.fn(),
  };

  const useCase = new LoginUseCase(
    users as never,
    passwords as never,
    tokens as never,
    refreshTokens as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects missing credentials', async () => {
    await expect(
      useCase.execute({ identifier: '', password: '' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects unknown users', async () => {
    users.findByEmailOrPhone.mockResolvedValue(null);

    await expect(
      useCase.execute({
        identifier: 'missing@motodash.local',
        password: 'Password123!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('issues tokens for valid credentials', async () => {
    users.findByEmailOrPhone.mockResolvedValue(user);
    passwords.compare.mockResolvedValue(true);
    tokens.issueTokens.mockResolvedValue({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: '15m',
    });
    tokens.hashRefreshToken.mockReturnValue('hash');
    tokens.getRefreshExpiresAt.mockReturnValue(new Date(Date.now() + 1000));

    const result = await useCase.execute({
      identifier: 'owner@motodash.local',
      password: 'Password123!',
    });

    expect(result.user.email).toBe('owner@motodash.local');
    expect(result.tokens.accessToken).toBe('access');
    expect(refreshTokens.create).toHaveBeenCalled();
  });
});
