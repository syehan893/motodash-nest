import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { Response } from 'express';
import { CreateEmployeeUseCase } from '../../application/owner/create-employee.use-case';
import { ExportAccountingCsvUseCase } from '../../application/owner/export-accounting.use-case';
import { GetOwnerAnalyticsUseCase } from '../../application/owner/get-analytics.use-case';
import { GetOwnerDashboardUseCase } from '../../application/owner/get-dashboard.use-case';
import { GetEmployeeProductivityUseCase } from '../../application/owner/get-employee-productivity.use-case';
import { ListEmployeesUseCase } from '../../application/owner/list-employees.use-case';
import { UpdateEmployeeUseCase } from '../../application/owner/update-employee.use-case';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@ApiTags('owner')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.OWNER)
@Controller('owner')
export class OwnerController {
  constructor(
    private readonly getDashboardUseCase: GetOwnerDashboardUseCase,
    private readonly getAnalyticsUseCase: GetOwnerAnalyticsUseCase,
    private readonly exportAccountingCsvUseCase: ExportAccountingCsvUseCase,
    private readonly listEmployeesUseCase: ListEmployeesUseCase,
    private readonly createEmployeeUseCase: CreateEmployeeUseCase,
    private readonly updateEmployeeUseCase: UpdateEmployeeUseCase,
    private readonly getEmployeeProductivityUseCase: GetEmployeeProductivityUseCase,
  ) {}

  @Get('dashboard')
  @ApiOperation({
    summary: "Today's revenue, jobs, and active queue (all branches or one)",
  })
  dashboard(
    @CurrentUser() user: RequestUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.getDashboardUseCase.execute(user, { branchId });
  }

  @Get('analytics')
  @ApiOperation({
    summary:
      'Analytics for date range: revenue by branch/service, jobs by washer, avg job value',
  })
  analytics(
    @CurrentUser() user: RequestUser,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.getAnalyticsUseCase.execute(user, {
      preset: query.preset,
      from: query.from,
      to: query.to,
      branchId: query.branchId,
    });
  }

  @Get('accounting/export')
  @ApiOperation({ summary: 'Export accounting CSV for a date range' })
  @ApiProduces('text/csv')
  @ApiOkResponse({ description: 'CSV file download' })
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportAccounting(
    @CurrentUser() user: RequestUser,
    @Query() query: AnalyticsQueryDto,
    @Res() res: Response,
  ) {
    const result = await this.exportAccountingCsvUseCase.execute(user, {
      preset: query.preset,
      from: query.from,
      to: query.to,
      branchId: query.branchId,
    });
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.csv);
  }

  @Get('employees')
  @ApiOperation({ summary: 'List washers assigned to owned branches' })
  listEmployees(@CurrentUser() user: RequestUser) {
    return this.listEmployeesUseCase.execute(user);
  }

  @Post('employees')
  @ApiOperation({ summary: 'Add washer and assign branches' })
  createEmployee(
    @Body() dto: CreateEmployeeDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.createEmployeeUseCase.execute(dto, user);
  }

  @Patch('employees/:id')
  @ApiOperation({ summary: 'Update washer active flag and/or branch assignments' })
  updateEmployee(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEmployeeDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.updateEmployeeUseCase.execute(id, dto, user);
  }

  @Get('employees/:id/productivity')
  @ApiOperation({ summary: 'Washer productivity (jobs + revenue) for a period' })
  productivity(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.getEmployeeProductivityUseCase.execute(id, user, {
      preset: query.preset,
      from: query.from,
      to: query.to,
    });
  }
}
