import { Module } from '@nestjs/common';
import { GetBranchUseCase } from '../application/branches/get-branch.use-case';
import { ListBranchesUseCase } from '../application/branches/list-branches.use-case';
import { SwitchBranchContextUseCase } from '../application/branches/switch-branch-context.use-case';
import { BRANCH_REPOSITORY } from '../domain/repositories/branch.repository';
import { PrismaBranchRepository } from '../infrastructure/repositories/prisma-branch.repository';
import { BranchesController } from '../presentation/branches/branches.controller';
import { AuthModule } from './auth.module';

@Module({
  imports: [AuthModule],
  controllers: [BranchesController],
  providers: [
    ListBranchesUseCase,
    GetBranchUseCase,
    SwitchBranchContextUseCase,
    { provide: BRANCH_REPOSITORY, useClass: PrismaBranchRepository },
  ],
  exports: [BRANCH_REPOSITORY],
})
export class BranchesModule {}
