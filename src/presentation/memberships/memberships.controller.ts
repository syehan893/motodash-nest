import {
  Body,
  Controller,
  Delete,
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
import { AdjustMembershipUseCase } from '../../application/memberships/adjust-membership.use-case';
import { ApplyMembershipToJobUseCase } from '../../application/memberships/apply-membership-to-job.use-case';
import { CancelMembershipUseCase } from '../../application/memberships/cancel-membership.use-case';
import { CreateMembershipUseCase } from '../../application/memberships/create-membership.use-case';
import { CreateMembershipPackageUseCase } from '../../application/memberships/create-package.use-case';
import { DeleteMembershipPackageUseCase } from '../../application/memberships/delete-package.use-case';
import { ListActiveMembersUseCase } from '../../application/memberships/list-active-members.use-case';
import { ListMembershipPackagesUseCase } from '../../application/memberships/list-packages.use-case';
import { LookupMembershipUseCase } from '../../application/memberships/lookup-membership.use-case';
import { UpdateMembershipPackageUseCase } from '../../application/memberships/update-package.use-case';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdjustMembershipDto } from './dto/adjust-membership.dto';
import { ApplyMembershipDto } from './dto/apply-membership.dto';
import { CreateMembershipDto } from './dto/create-membership.dto';
import { CreateMembershipPackageDto } from './dto/create-package.dto';
import { LookupMembershipQueryDto } from './dto/lookup-membership.dto';
import { UpdateMembershipPackageDto } from './dto/update-package.dto';

@ApiTags('memberships')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class MembershipsController {
  constructor(
    private readonly createPackageUseCase: CreateMembershipPackageUseCase,
    private readonly updatePackageUseCase: UpdateMembershipPackageUseCase,
    private readonly listPackagesUseCase: ListMembershipPackagesUseCase,
    private readonly deletePackageUseCase: DeleteMembershipPackageUseCase,
    private readonly createMembershipUseCase: CreateMembershipUseCase,
    private readonly listActiveMembersUseCase: ListActiveMembersUseCase,
    private readonly adjustMembershipUseCase: AdjustMembershipUseCase,
    private readonly cancelMembershipUseCase: CancelMembershipUseCase,
    private readonly lookupMembershipUseCase: LookupMembershipUseCase,
    private readonly applyMembershipToJobUseCase: ApplyMembershipToJobUseCase,
  ) {}

  @Get('membership-packages')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'List membership packages (owner)' })
  listPackages(@CurrentUser() user: RequestUser) {
    return this.listPackagesUseCase.execute(user);
  }

  @Post('membership-packages')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Create membership package (owner)' })
  createPackage(
    @Body() dto: CreateMembershipPackageDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.createPackageUseCase.execute(dto, user);
  }

  @Patch('membership-packages/:id')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Update membership package (owner)' })
  updatePackage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMembershipPackageDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.updatePackageUseCase.execute(id, dto, user);
  }

  @Delete('membership-packages/:id')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Soft-deactivate membership package (owner)' })
  deletePackage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.deletePackageUseCase.execute(id, user);
  }

  @Post('memberships')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Issue a membership to a customer (owner)' })
  createMembership(
    @Body() dto: CreateMembershipDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.createMembershipUseCase.execute(dto, user);
  }

  @Get('branches/:branchId/memberships')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'List active members for a branch (owner)' })
  listMembers(
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.listActiveMembersUseCase.execute(branchId, user);
  }

  @Get('branches/:branchId/memberships/lookup')
  @ApiOperation({
    summary: 'Lookup membership by code or phone (shows remaining before apply)',
  })
  @ApiQuery({ name: 'code', required: false })
  @ApiQuery({ name: 'phone', required: false })
  lookup(
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @Query() query: LookupMembershipQueryDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.lookupMembershipUseCase.execute(
      { branchId, code: query.code, phone: query.phone },
      user,
    );
  }

  @Patch('memberships/:id')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Manually adjust a membership (owner)' })
  adjust(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdjustMembershipDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.adjustMembershipUseCase.execute(id, dto, user);
  }

  @Post('memberships/:id/cancel')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Cancel (deactivate) a membership (owner)' })
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.cancelMembershipUseCase.execute(id, user);
  }

  @Post('jobs/:jobId/membership')
  @ApiOperation({
    summary:
      'Apply membership to a job by membershipId, code, or phone; adjusts payableCents',
  })
  applyToJob(
    @Param('jobId', ParseUUIDPipe) jobId: string,
    @Body() dto: ApplyMembershipDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.applyMembershipToJobUseCase.execute({ jobId, ...dto }, user);
  }
}
