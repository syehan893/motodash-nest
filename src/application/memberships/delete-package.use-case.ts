import { Inject, Injectable } from '@nestjs/common';
import { MembershipPackage } from '../../domain/entities/membership.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
} from '../../domain/errors/domain.error';
import {
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';

@Injectable()
export class DeleteMembershipPackageUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
  ) {}

  async execute(
    packageId: string,
    actor: { id: string; role: UserRole },
  ): Promise<MembershipPackage> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can manage membership packages');
    }
    const existing = await this.memberships.findPackageById(packageId);
    if (!existing || existing.ownerId !== actor.id) {
      throw new NotFoundError('Membership package not found');
    }
    return this.memberships.softDeactivatePackage(packageId);
  }
}
