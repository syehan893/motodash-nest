import { Module } from '@nestjs/common';
import { AdjustMembershipUseCase } from '../application/memberships/adjust-membership.use-case';
import { ApplyMembershipToJobUseCase } from '../application/memberships/apply-membership-to-job.use-case';
import { CancelMembershipUseCase } from '../application/memberships/cancel-membership.use-case';
import { CreateMembershipUseCase } from '../application/memberships/create-membership.use-case';
import { CreateMembershipPackageUseCase } from '../application/memberships/create-package.use-case';
import { DeleteMembershipPackageUseCase } from '../application/memberships/delete-package.use-case';
import { ListActiveMembersUseCase } from '../application/memberships/list-active-members.use-case';
import { ListMembershipPackagesUseCase } from '../application/memberships/list-packages.use-case';
import { LookupMembershipUseCase } from '../application/memberships/lookup-membership.use-case';
import { UpdateMembershipPackageUseCase } from '../application/memberships/update-package.use-case';
import { MembershipsController } from '../presentation/memberships/memberships.controller';
import { AuthModule } from './auth.module';
import { BranchesModule } from './branches.module';
import { JobsModule } from './jobs.module';
import { MembershipPersistenceModule } from './membership-persistence.module';

@Module({
  imports: [
    AuthModule,
    BranchesModule,
    JobsModule,
    MembershipPersistenceModule,
  ],
  controllers: [MembershipsController],
  providers: [
    CreateMembershipPackageUseCase,
    UpdateMembershipPackageUseCase,
    ListMembershipPackagesUseCase,
    DeleteMembershipPackageUseCase,
    CreateMembershipUseCase,
    ListActiveMembersUseCase,
    AdjustMembershipUseCase,
    CancelMembershipUseCase,
    LookupMembershipUseCase,
    ApplyMembershipToJobUseCase,
  ],
})
export class MembershipsModule {}
