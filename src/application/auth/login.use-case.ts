import { Inject, Injectable } from '@nestjs/common';
import {
  UnauthorizedError,
  ValidationError,
} from '../../domain/errors/domain.error';
import {
  USER_REPOSITORY,
  UserRepository,
} from '../../domain/repositories/user.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  RefreshTokenRepository,
} from '../../domain/repositories/refresh-token.repository';
import { AuthResult } from './auth.types';
import { PASSWORD_HASHER, PasswordHasher } from './password.hasher.port';
import { TOKEN_SERVICE, TokenService } from './token.service.port';

export type LoginCommand = {
  identifier: string;
  password: string;
};

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwords: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async execute(command: LoginCommand): Promise<AuthResult> {
    const identifier = command.identifier?.trim();
    if (!identifier || !command.password) {
      throw new ValidationError('Email/phone and password are required');
    }

    const user = await this.users.findByEmailOrPhone(identifier);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const valid = await this.passwords.compare(
      command.password,
      user.passwordHash,
    );
    if (!valid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const issued = await this.tokens.issueTokens(user.id, user.role);
    await this.refreshTokens.create({
      userId: user.id,
      tokenHash: this.tokens.hashRefreshToken(issued.refreshToken),
      expiresAt: this.tokens.getRefreshExpiresAt(),
    });

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      tokens: issued,
    };
  }
}
