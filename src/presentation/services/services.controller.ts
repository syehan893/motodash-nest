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
import { CreateServiceUseCase } from '../../application/services/create-service.use-case';
import { DeleteServiceUseCase } from '../../application/services/delete-service.use-case';
import { ListServicesUseCase } from '../../application/services/list-services.use-case';
import { UpdateServiceUseCase } from '../../application/services/update-service.use-case';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

@ApiTags('services')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('services')
export class ServicesController {
  constructor(
    private readonly listServicesUseCase: ListServicesUseCase,
    private readonly createServiceUseCase: CreateServiceUseCase,
    private readonly updateServiceUseCase: UpdateServiceUseCase,
    private readonly deleteServiceUseCase: DeleteServiceUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List services for a branch (washer sees active only)',
  })
  @ApiQuery({ name: 'branchId', required: true })
  list(
    @Query('branchId', ParseUUIDPipe) branchId: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.listServicesUseCase.execute(branchId, user);
  }

  @Post()
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Create a branch-scoped service (owner)' })
  create(@Body() dto: CreateServiceDto, @CurrentUser() user: RequestUser) {
    return this.createServiceUseCase.execute(dto, user);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Update a service (owner)' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.updateServiceUseCase.execute(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER)
  @ApiOperation({ summary: 'Soft-deactivate a service (owner)' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.deleteServiceUseCase.execute(id, user);
  }
}
