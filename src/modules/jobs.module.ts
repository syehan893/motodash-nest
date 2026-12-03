import { Module } from '@nestjs/common';
import { CallNextJobUseCase } from '../application/jobs/call-next-job.use-case';
import { CreateWalkInJobUseCase } from '../application/jobs/create-walk-in-job.use-case';
import { GetJobUseCase } from '../application/jobs/get-job.use-case';
import { JOB_EVENTS } from '../application/jobs/job-events.port';
import { ListActiveQueueUseCase } from '../application/jobs/list-active-queue.use-case';
import { ListWasherTodayJobsUseCase } from '../application/jobs/list-washer-today-jobs.use-case';
import { ReorderQueueUseCase } from '../application/jobs/reorder-queue.use-case';
import { UpdateJobServicesUseCase } from '../application/jobs/update-job-services.use-case';
import { UpdateJobStatusUseCase } from '../application/jobs/update-job-status.use-case';
import { JOB_REPOSITORY } from '../domain/repositories/job.repository';
import { PrismaJobRepository } from '../infrastructure/repositories/prisma-job.repository';
import { QueueRealtimeGateway } from '../infrastructure/realtime/queue-realtime.gateway';
import { SocketJobEventsPublisher } from '../infrastructure/realtime/socket-job-events.publisher';
import { JobsController } from '../presentation/jobs/jobs.controller';
import { AuthModule } from './auth.module';
import { BranchesModule } from './branches.module';
import { MembershipPersistenceModule } from './membership-persistence.module';

@Module({
  imports: [AuthModule, BranchesModule, MembershipPersistenceModule],
  controllers: [JobsController],
  providers: [
    CreateWalkInJobUseCase,
    ListActiveQueueUseCase,
    ReorderQueueUseCase,
    CallNextJobUseCase,
    GetJobUseCase,
    UpdateJobServicesUseCase,
    UpdateJobStatusUseCase,
    ListWasherTodayJobsUseCase,
    QueueRealtimeGateway,
    { provide: JOB_REPOSITORY, useClass: PrismaJobRepository },
    { provide: JOB_EVENTS, useClass: SocketJobEventsPublisher },
  ],
  exports: [JOB_REPOSITORY, JOB_EVENTS, QueueRealtimeGateway],
})
export class JobsModule {}

