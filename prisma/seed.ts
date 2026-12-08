import {
  MembershipType,
  PrismaClient,
  UserRole,
  VehicleType,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  await prisma.membershipUsage.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.jobStatusEvent.deleteMany();
  await prisma.jobService.deleteMany();
  await prisma.job.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.membershipPackageService.deleteMany();
  await prisma.membershipPackage.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.service.deleteMany();
  await prisma.branchAssignment.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.user.deleteMany();

  const owner = await prisma.user.create({
    data: {
      name: 'Owner Demo',
      email: 'owner@motodash.local',
      phone: '+628111000001',
      passwordHash,
      role: UserRole.OWNER,
    },
  });

  const washerA = await prisma.user.create({
    data: {
      name: 'Washer Andi',
      email: 'washer.andi@motodash.local',
      phone: '+628111000002',
      passwordHash,
      role: UserRole.WASHER,
    },
  });

  const washerB = await prisma.user.create({
    data: {
      name: 'Washer Budi',
      email: 'washer.budi@motodash.local',
      phone: '+628111000003',
      passwordHash,
      role: UserRole.WASHER,
    },
  });

  const branchCentral = await prisma.branch.create({
    data: {
      name: 'Motodash Central',
      address: 'Jl. Sudirman No. 1, Jakarta',
      timezone: 'Asia/Jakarta',
      ownerId: owner.id,
    },
  });

  const branchNorth = await prisma.branch.create({
    data: {
      name: 'Motodash North',
      address: 'Jl. Kelapa Gading Raya No. 12, Jakarta',
      timezone: 'Asia/Jakarta',
      ownerId: owner.id,
    },
  });

  await prisma.branchAssignment.createMany({
    data: [
      { userId: washerA.id, branchId: branchCentral.id },
      { userId: washerA.id, branchId: branchNorth.id },
      { userId: washerB.id, branchId: branchCentral.id },
    ],
  });

  const catalog = [
    {
      name: 'Basic Car Wash',
      description: 'Exterior wash for cars',
      vehicleType: VehicleType.CAR,
      priceCents: 35000,
      durationMin: 30,
    },
    {
      name: 'Basic Motorcycle Wash',
      description: 'Exterior wash for motorcycles',
      vehicleType: VehicleType.MOTORCYCLE,
      priceCents: 15000,
      durationMin: 15,
    },
    {
      name: 'Interior Detailing',
      description: 'Vacuum and interior wipe-down',
      vehicleType: VehicleType.CAR,
      priceCents: 75000,
      durationMin: 45,
    },
    {
      name: 'Wax Coating',
      description: 'Protective wax layer',
      vehicleType: VehicleType.CAR,
      priceCents: 100000,
      durationMin: 40,
    },
  ];

  for (const branch of [branchCentral, branchNorth]) {
    for (const item of catalog) {
      await prisma.service.create({
        data: {
          branchId: branch.id,
          ...item,
        },
      });
    }
  }

  const visitPackage = await prisma.membershipPackage.create({
    data: {
      ownerId: owner.id,
      name: '5-Wash Car Package',
      type: MembershipType.VISIT_BASED,
      priceCents: 150000,
      visitQuota: 5,
      applicableServices: {
        create: [{ serviceName: 'Basic Car Wash' }],
      },
    },
  });

  const monthlyPackage = await prisma.membershipPackage.create({
    data: {
      ownerId: owner.id,
      name: 'Monthly Unlimited Motorcycle',
      type: MembershipType.DURATION_UNLIMITED,
      priceCents: 200000,
      durationDays: 30,
      applicableServices: {
        create: [{ serviceName: 'Basic Motorcycle Wash' }],
      },
    },
  });

  await prisma.membership.create({
    data: {
      packageId: visitPackage.id,
      branchId: branchCentral.id,
      code: 'MD-VISIT01',
      customerName: 'Siti Rahma',
      customerPhone: '+628121000111',
      visitsRemaining: 5,
    },
  });

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);
  await prisma.membership.create({
    data: {
      packageId: monthlyPackage.id,
      branchId: branchCentral.id,
      code: 'MD-MONTH01',
      customerName: 'Rudi Hartono',
      customerPhone: '+628121000222',
      expiresAt,
    },
  });

  // eslint-disable-next-line no-console
  console.log('Seed completed');
  // eslint-disable-next-line no-console
  console.log({
    owner: owner.email,
    washers: [washerA.email, washerB.email],
    password: 'Password123!',
    branches: [branchCentral.name, branchNorth.name],
    memberships: ['MD-VISIT01', 'MD-MONTH01'],
  });
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
