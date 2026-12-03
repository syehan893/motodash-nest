import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { AuthModule } from './modules/auth.module';
import { BranchesModule } from './modules/branches.module';
import { JobsModule } from './modules/jobs.module';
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
  ],
  controllers: [HealthController],
})
export class AppModule {}
