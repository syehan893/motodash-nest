import { Module } from '@nestjs/common';
import { MEMBERSHIP_REPOSITORY } from '../domain/repositories/membership.repository';
import { PrismaMembershipRepository } from '../infrastructure/repositories/prisma-membership.repository';

@Module({
  providers: [
    { provide: MEMBERSHIP_REPOSITORY, useClass: PrismaMembershipRepository },
  ],
  exports: [MEMBERSHIP_REPOSITORY],
})
export class MembershipPersistenceModule {}
