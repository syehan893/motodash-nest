import { UserRole } from '../../domain/enums/user-role.enum';

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
};

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
};

export type AuthResult = {
  user: AuthenticatedUser;
  tokens: AuthTokens;
};

export type JwtPayload = {
  sub: string;
  role: UserRole;
  type: 'access' | 'refresh';
  jti?: string;
};
