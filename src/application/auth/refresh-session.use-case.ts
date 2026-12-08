import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../domain/errors/domain.error';
import {
  REFRESH_TOKEN_REPOSITORY,
  RefreshTokenRepository,
} from '../../domain/repositories/refresh-token.repository';
import {
  USER_REPOSITORY,
  UserRepository,
} from '../../domain/repositories/user.repository';
import { AuthResult } from './auth.types';
import { TOKEN_SERVICE, TokenService } from './token.service.port';

@Injectable()
export class RefreshSessionUseCase {
  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(refreshToken: string): Promise<AuthResult> {
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token is required');
    }

    let payload;
    try {
      payload = await this.tokens.verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const hash = this.tokens.hashRefreshToken(refreshToken);
    const stored = await this.refreshTokens.findByTokenHash(hash);
    if (!stored || !stored.isActive || stored.userId !== payload.sub) {
      throw new UnauthorizedError('Refresh token is revoked or expired');
    }

    const user = await this.users.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('User is inactive or not found');
    }

    await this.refreshTokens.revokeById(stored.id);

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
