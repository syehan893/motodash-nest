import { Inject, Injectable } from '@nestjs/common';
import { MembershipPackage } from '../../domain/entities/membership.entity';
import { MembershipType } from '../../domain/enums/membership-type.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../domain/errors/domain.error';
import {
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';
import {
  normalizeServiceNames,
  validatePackageShape,
} from './create-package.use-case';

@Injectable()
export class UpdateMembershipPackageUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
  ) {}

  async execute(
    packageId: string,
    input: {
      name?: string;
      priceCents?: number;
      visitQuota?: number | null;
      durationDays?: number | null;
      applicableServiceNames?: string[];
      isActive?: boolean;
    },
    actor: { id: string; role: UserRole },
  ): Promise<MembershipPackage> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can manage membership packages');
    }

    const existing = await this.memberships.findPackageById(packageId);
    if (!existing || existing.ownerId !== actor.id) {
      throw new NotFoundError('Membership package not found');
    }

    const nextType = existing.type;
    validatePackageShape({
      name: input.name ?? existing.name,
      type: nextType,
      priceCents: input.priceCents ?? existing.priceCents,
      visitQuota:
        input.visitQuota !== undefined ? input.visitQuota : existing.visitQuota,
      durationDays:
        input.durationDays !== undefined
          ? input.durationDays
          : existing.durationDays,
    });

    if (
      nextType === MembershipType.VISIT_BASED &&
      input.durationDays != null
    ) {
      throw new ValidationError(
        'durationDays is only valid for DURATION_UNLIMITED packages',
      );
    }

    return this.memberships.updatePackage(packageId, {
      ...input,
      name: input.name?.trim(),
      applicableServiceNames:
        input.applicableServiceNames !== undefined
          ? normalizeServiceNames(input.applicableServiceNames)
          : undefined,
    });
  }
}
