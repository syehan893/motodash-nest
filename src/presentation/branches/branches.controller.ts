import { Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { GetBranchUseCase } from '../../application/branches/get-branch.use-case';
import { ListBranchesUseCase } from '../../application/branches/list-branches.use-case';
import { SwitchBranchContextUseCase } from '../../application/branches/switch-branch-context.use-case';
import {
  CurrentUser,
  RequestUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('branches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('branches')
export class BranchesController {
  constructor(
    private readonly listBranchesUseCase: ListBranchesUseCase,
    private readonly getBranchUseCase: GetBranchUseCase,
    private readonly switchBranchContextUseCase: SwitchBranchContextUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'List branches (owner: owned branches; washer: assigned branches)',
  })
  list(@CurrentUser() user: RequestUser) {
    return this.listBranchesUseCase.execute(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a branch if accessible' })
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.getBranchUseCase.execute(id, user);
  }

  @Post(':id/switch')
  @ApiOperation({
    summary: 'Validate and switch active branch context for the client',
  })
  switch(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: RequestUser,
  ) {
    return this.switchBranchContextUseCase.execute(id, user);
  }
}
