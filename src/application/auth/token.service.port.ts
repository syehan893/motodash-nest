import { AuthTokens, JwtPayload } from './auth.types';
import { UserRole } from '../../domain/enums/user-role.enum';

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

export interface TokenService {
  issueTokens(userId: string, role: UserRole): Promise<AuthTokens>;
  hashRefreshToken(rawToken: string): string;
  verifyAccessToken(token: string): Promise<JwtPayload>;
  verifyRefreshToken(token: string): Promise<JwtPayload>;
  getRefreshExpiresAt(): Date;
}
