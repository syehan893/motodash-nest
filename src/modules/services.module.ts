import { Module } from '@nestjs/common';
import { CreateServiceUseCase } from '../application/services/create-service.use-case';
import { DeleteServiceUseCase } from '../application/services/delete-service.use-case';
import { ListServicesUseCase } from '../application/services/list-services.use-case';
import { UpdateServiceUseCase } from '../application/services/update-service.use-case';
import { SERVICE_REPOSITORY } from '../domain/repositories/service.repository';
import { PrismaServiceRepository } from '../infrastructure/repositories/prisma-service.repository';
import { ServicesController } from '../presentation/services/services.controller';
import { AuthModule } from './auth.module';
import { BranchesModule } from './branches.module';

@Module({
  imports: [AuthModule, BranchesModule],
  controllers: [ServicesController],
  providers: [
    ListServicesUseCase,
    CreateServiceUseCase,
    UpdateServiceUseCase,
    DeleteServiceUseCase,
    { provide: SERVICE_REPOSITORY, useClass: PrismaServiceRepository },
  ],
  exports: [SERVICE_REPOSITORY],
})
export class ServicesModule {}
