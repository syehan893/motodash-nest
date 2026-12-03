import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CallNextJobUseCase } from '../../application/jobs/call-next-job.use-case';
import { CreateWalkInJobUseCase } from '../../application/jobs/create-walk-in-job.use-case';
import { GetJobUseCase } from '../../application/jobs/get-job.use-case';
import { ListActiveQueueUseCase } from '../../application/jobs/list-active-queue.use-case';
import { ListWasherTodayJobsUseCase } from '../../application/jobs/list-washer-today-jobs.use-case';
import { ReorderQueueUseCase } from '../../application/jobs/reorder-queue.use-case';
import { UpdateJobServicesUseCase } from '../../application/jobs/update-job-services.use-case';
import { UpdateJobStatusUseCase } from '../../application/jobs/update-job-status.use-case';
import { JobStatus } from '../../domain/enums/job-status.enum';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateWalkInJobDto } from './dto/create-walk-in-job.dto';
import { ReorderQueueDto } from './dto/reorder-queue.dto';
import { UpdateJobServicesDto } from './dto/update-job-services.dto';
import { UpdateJobStatusDto } from './dto/update-job-status.dto';

@ApiTags('jobs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class JobsController {
  constructor(
    private readonly createWalkInJobUseCase: CreateWalkInJobUseCase,
    private readonly listActiveQueueUseCase: ListActiveQueueUseCase,
    private readonly reorderQueueUseCase: ReorderQueueUseCase,
    private readonly callNextJobUseCase: CallNextJobUseCase,
    private readonly getJobUseCase: GetJobUseCase,
    private readonly updateJobServicesUseCase: UpdateJobServicesUseCase,
    private readonly updateJobStatusUseCase: UpdateJobStatusUseCase,
    private readonly listWasherTodayJobsUseCase: ListWasherTodayJobsUseCase,
  ) {}

  @Post('branches/:branchId/jobs')
  @ApiOperation({ summary: 'Add a walk-in vehicle to the branch queue' })
  createWalkIn(
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @Body() dto: CreateWalkInJobDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.createWalkInJobUseCase.execute({ ...dto, branchId }, user);
  }

  @Get('branches/:branchId/queue')
  @ApiOperation({ summary: 'List active queue for a branch' })
  listQueue(
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.listActiveQueueUseCase.execute(branchId, user);
  }

  @Post('branches/:branchId/queue/reorder')
  @ApiOperation({ summary: 'Reorder WAITING jobs in the branch queue' })
  reorder(
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @Body() dto: ReorderQueueDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.reorderQueueUseCase.execute(branchId, dto.orderedJobIds, user);
  }

  @Post('branches/:branchId/queue/call-next')
  @ApiOperation({
    summary: 'Call next WAITING job and move it to WASHING',
  })
  callNext(
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.callNextJobUseCase.execute(branchId, user);
  }

  @Get('jobs/my-today')
  @ApiOperation({
    summary: "List today's jobs for the current washer (optional filters)",
  })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: JobStatus })
  myToday(
    @CurrentUser() user: RequestUser,
    @Query('branchId') branchId?: string,
    @Query('status') status?: JobStatus,
  ) {
    return this.listWasherTodayJobsUseCase.execute(user, { branchId, status });
  }

  @Get('jobs/:id')
  @ApiOperation({ summary: 'Get job detail including services and payment' })
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.getJobUseCase.execute(id, user);
  }

  @Patch('jobs/:id/services')
  @ApiOperation({
    summary: 'Replace job services and notes; recalculates totalCents',
  })
  updateServices(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobServicesDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.updateJobServicesUseCase.execute(id, dto, user);
  }

  @Patch('jobs/:id/status')
  @ApiOperation({
    summary:
      'Transition job status (forward-only or CANCELLED). Cash payment required on COMPLETED.',
  })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateJobStatusDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.updateJobStatusUseCase.execute(
      {
        jobId: id,
        toStatus: dto.toStatus,
        paidAmountCents: dto.paidAmountCents,
      },
      user,
    );
  }
}
