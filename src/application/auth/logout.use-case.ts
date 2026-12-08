import { Inject, Injectable } from '@nestjs/common';
import {
  REFRESH_TOKEN_REPOSITORY,
  RefreshTokenRepository,
} from '../../domain/repositories/refresh-token.repository';
import { TOKEN_SERVICE, TokenService } from './token.service.port';

@Injectable()
export class LogoutUseCase {
  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async execute(input: {
    userId: string;
    refreshToken?: string;
    allSessions?: boolean;
  }): Promise<void> {
    if (input.allSessions) {
      await this.refreshTokens.revokeAllForUser(input.userId);
      return;
    }

    if (!input.refreshToken) {
      await this.refreshTokens.revokeAllForUser(input.userId);
      return;
    }

    const hash = this.tokens.hashRefreshToken(input.refreshToken);
    const stored = await this.refreshTokens.findByTokenHash(hash);
    if (stored && stored.userId === input.userId) {
      await this.refreshTokens.revokeById(stored.id);
    }
  }
}
