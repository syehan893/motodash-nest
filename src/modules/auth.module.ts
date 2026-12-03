import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { GetProfileUseCase } from '../application/auth/get-profile.use-case';
import { LoginUseCase } from '../application/auth/login.use-case';
import { LogoutUseCase } from '../application/auth/logout.use-case';
import { PASSWORD_HASHER } from '../application/auth/password.hasher.port';
import { RefreshSessionUseCase } from '../application/auth/refresh-session.use-case';
import { TOKEN_SERVICE } from '../application/auth/token.service.port';
import { REFRESH_TOKEN_REPOSITORY } from '../domain/repositories/refresh-token.repository';
import { USER_REPOSITORY } from '../domain/repositories/user.repository';
import { BcryptPasswordHasher } from '../infrastructure/auth/bcrypt-password.hasher';
import { JwtTokenService } from '../infrastructure/auth/jwt-token.service';
import { PrismaRefreshTokenRepository } from '../infrastructure/repositories/prisma-refresh-token.repository';
import { PrismaUserRepository } from '../infrastructure/repositories/prisma-user.repository';
import { AuthController } from '../presentation/auth/auth.controller';
import { JwtAuthGuard } from '../presentation/common/guards/jwt-auth.guard';
import { RolesGuard } from '../presentation/common/guards/roles.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    LoginUseCase,
    RefreshSessionUseCase,
    LogoutUseCase,
    GetProfileUseCase,
    JwtAuthGuard,
    RolesGuard,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    {
      provide: REFRESH_TOKEN_REPOSITORY,
      useClass: PrismaRefreshTokenRepository,
    },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
  ],
  exports: [
    TOKEN_SERVICE,
    USER_REPOSITORY,
    REFRESH_TOKEN_REPOSITORY,
    PASSWORD_HASHER,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class AuthModule {}
