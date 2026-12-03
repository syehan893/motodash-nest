import { Inject, Injectable } from '@nestjs/common';
import { MembershipPackage } from '../../domain/entities/membership.entity';
import { MembershipType } from '../../domain/enums/membership-type.enum';
import { UserRole } from '../../domain/enums/user-role.enum';
import {
  ForbiddenError,
  ValidationError,
} from '../../domain/errors/domain.error';
import {
  MEMBERSHIP_REPOSITORY,
  MembershipRepository,
} from '../../domain/repositories/membership.repository';

export type CreatePackageCommand = {
  name: string;
  type: MembershipType;
  priceCents: number;
  visitQuota?: number | null;
  durationDays?: number | null;
  applicableServiceNames?: string[];
};

@Injectable()
export class CreateMembershipPackageUseCase {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly memberships: MembershipRepository,
  ) {}

  async execute(
    command: CreatePackageCommand,
    actor: { id: string; role: UserRole },
  ): Promise<MembershipPackage> {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenError('Only owners can manage membership packages');
    }

    validatePackageShape(command);

    return this.memberships.createPackage({
      ownerId: actor.id,
      name: command.name.trim(),
      type: command.type,
      priceCents: command.priceCents,
      visitQuota: command.visitQuota ?? null,
      durationDays: command.durationDays ?? null,
      applicableServiceNames: normalizeServiceNames(
        command.applicableServiceNames ?? [],
      ),
    });
  }
}

export function validatePackageShape(command: {
  name: string;
  type: MembershipType;
  priceCents: number;
  visitQuota?: number | null;
  durationDays?: number | null;
}): void {
  if (!command.name?.trim()) {
    throw new ValidationError('Package name is required');
  }
  if (command.priceCents == null || command.priceCents < 0) {
    throw new ValidationError('priceCents must be a non-negative integer');
  }
  if (command.type === MembershipType.VISIT_BASED) {
    if (!command.visitQuota || command.visitQuota < 1) {
      throw new ValidationError(
        'visitQuota is required for VISIT_BASED packages',
      );
    }
  }
  if (command.type === MembershipType.DURATION_UNLIMITED) {
    if (!command.durationDays || command.durationDays < 1) {
      throw new ValidationError(
        'durationDays is required for DURATION_UNLIMITED packages',
      );
    }
  }
}

export function normalizeServiceNames(names: string[]): string[] {
  return [
    ...new Set(
      names
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  ];
}
