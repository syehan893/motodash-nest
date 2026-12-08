import { Module } from '@nestjs/common';
import { CreateEmployeeUseCase } from '../application/owner/create-employee.use-case';
import { ExportAccountingCsvUseCase } from '../application/owner/export-accounting.use-case';
import { GetOwnerAnalyticsUseCase } from '../application/owner/get-analytics.use-case';
import { GetOwnerDashboardUseCase } from '../application/owner/get-dashboard.use-case';
import { GetEmployeeProductivityUseCase } from '../application/owner/get-employee-productivity.use-case';
import { ListEmployeesUseCase } from '../application/owner/list-employees.use-case';
import { UpdateEmployeeUseCase } from '../application/owner/update-employee.use-case';
import { ANALYTICS_REPOSITORY } from '../domain/repositories/analytics.repository';
import { EMPLOYEE_REPOSITORY } from '../domain/repositories/employee.repository';
import { PrismaAnalyticsRepository } from '../infrastructure/repositories/prisma-analytics.repository';
import { PrismaEmployeeRepository } from '../infrastructure/repositories/prisma-employee.repository';
import { OwnerController } from '../presentation/owner/owner.controller';
import { AuthModule } from './auth.module';
import { BranchesModule } from './branches.module';

@Module({
  imports: [AuthModule, BranchesModule],
  controllers: [OwnerController],
  providers: [
    GetOwnerDashboardUseCase,
    GetOwnerAnalyticsUseCase,
    ExportAccountingCsvUseCase,
    ListEmployeesUseCase,
    CreateEmployeeUseCase,
    UpdateEmployeeUseCase,
    GetEmployeeProductivityUseCase,
    { provide: ANALYTICS_REPOSITORY, useClass: PrismaAnalyticsRepository },
    { provide: EMPLOYEE_REPOSITORY, useClass: PrismaEmployeeRepository },
  ],
})
export class OwnerModule {}
