import { Inject, Injectable } from '@nestjs/common';
import { MembershipPackage } from '../../domain/entities/membership.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { ForbiddenError } from '../../domain/errors/domain.error';
import {
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';

@Injectable()
export class ListMembershipPackagesUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
  ) {}

  async execute(actor: {
    id: string;
    role: UserRole;
  }): Promise<MembershipPackage[]> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can list membership packages');
    }
    return this.memberships.listPackagesByOwner(actor.id);
  }
}
