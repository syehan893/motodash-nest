import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { AuthModule } from './modules/auth.module';
import { BranchesModule } from './modules/branches.module';
import { JobsModule } from './modules/jobs.module';
import { MembershipsModule } from './modules/memberships.module';
import { OwnerModule } from './modules/owner.module';
import { ServicesModule } from './modules/services.module';
import { HealthController } from './presentation/health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    BranchesModule,
    ServicesModule,
    JobsModule,
    MembershipsModule,
    OwnerModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

