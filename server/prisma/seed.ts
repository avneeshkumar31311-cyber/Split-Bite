import dotenv from 'dotenv';
dotenv.config({ path: new URL('../../.env', import.meta.url).pathname });

import bcrypt from 'bcryptjs';
import { calculateBillBreakdown } from '@splitbite/shared';
import { PrismaClient, type Prisma } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SplitBite demo database...');

  const passwordHash = await bcrypt.hash('password123', 10);

  const avneesh = await prisma.user.upsert({
    where: { email: 'avneesh@splitbite.demo' },
    update: {},
    create: {
      name: 'Avneesh',
      email: 'avneesh@splitbite.demo',
      passwordHash,
      upiId: 'avneesh@okaxis',
      isGuest: false,
    },
  });

  const rahul = await prisma.user.upsert({
    where: { email: 'rahul@splitbite.demo' },
    update: {},
    create: {
      name: 'Rahul',
      email: 'rahul@splitbite.demo',
      passwordHash,
      upiId: 'rahul@ybl',
      isGuest: false,
    },
  });

  const priya = await prisma.user.upsert({
    where: { email: 'priya@splitbite.demo' },
    update: {},
    create: {
      name: 'Priya',
      email: 'priya@splitbite.demo',
      passwordHash,
      upiId: 'priya@okicici',
      isGuest: false,
    },
  });

  const aman = await prisma.user.upsert({
    where: { email: 'aman@splitbite.demo' },
    update: {},
    create: {
      name: 'Aman',
      email: 'aman@splitbite.demo',
      passwordHash,
      upiId: 'aman@paytm',
      isGuest: false,
    },
  });

  const existingSample = await prisma.orderRoom.findUnique({
    where: { code: 'DEMO8800' },
  });

  if (!existingSample) {
    const sampleRoom = await prisma.orderRoom.create({
      data: {
        code: 'DEMO8800',
        hostId: avneesh.id,
        restaurantId: 'demo-rest-2',
        restaurantName: 'Nawab Biryani Express',
        dataSource: 'DEMO',
        status: 'ORDERED',
        feeSplitMode: 'PROPORTIONAL',
        taxTotalPaise: 12000,
        deliveryFeePaise: 0,
        packagingFeePaise: 0,
        platformFeePaise: 0,
        discountTotalPaise: 8000,
        appliedCouponCode: 'CAMPUS80',
        lockedAt: new Date(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        participants: {
          create: [
            { userId: avneesh.id, role: 'HOST' },
            { userId: rahul.id, role: 'MEMBER' },
            { userId: priya.id, role: 'MEMBER' },
            { userId: aman.id, role: 'MEMBER' },
          ],
        },
        items: {
          create: [
            {
              addedById: avneesh.id,
              externalItemId: 'item-b2',
              name: 'Paneer Tikka Biryani',
              unitPricePaise: 22000,
              quantity: 1,
              isShared: false,
            },
            {
              addedById: rahul.id,
              externalItemId: 'item-b1',
              name: 'Hyderabadi Chicken Dum Biryani',
              unitPricePaise: 25000,
              quantity: 1,
              isShared: false,
            },
            {
              addedById: priya.id,
              externalItemId: 'item-r1',
              name: 'Steamed Veg Momos (8 pcs)',
              unitPricePaise: 14000,
              quantity: 1,
              isShared: false,
            },
            {
              addedById: aman.id,
              externalItemId: 'item-b3',
              name: 'Hostel Special Combo',
              unitPricePaise: 23000,
              quantity: 1,
              isShared: false,
            },
          ],
        },
      },
      include: {
        participants: { include: { user: true } },
        items: true,
      },
    });

    const breakdown = calculateBillBreakdown({
      participants: sampleRoom.participants.map((p) => ({
        participantId: p.userId,
        name: p.user.name,
        upiId: p.user.upiId,
      })),
      items: sampleRoom.items.map((i) => ({
        itemId: i.id,
        name: i.name,
        addedById: i.addedById,
        unitPricePaise: i.unitPricePaise,
        quantity: i.quantity,
        isShared: i.isShared,
        shares: [],
      })),
      charges: {
        taxTotalPaise: sampleRoom.taxTotalPaise,
        deliveryFeePaise: sampleRoom.deliveryFeePaise,
        packagingFeePaise: sampleRoom.packagingFeePaise,
        platformFeePaise: sampleRoom.platformFeePaise,
        discountTotalPaise: sampleRoom.discountTotalPaise,
      },
      feeSplitMode: 'PROPORTIONAL',
    });

    await prisma.billSnapshot.create({
      data: {
        roomId: sampleRoom.id,
        version: 1,
        subtotalPaise: breakdown.subtotalPaise,
        grandTotalPaise: breakdown.grandTotalPaise,
        breakdownJson: breakdown as unknown as Prisma.InputJsonValue,
      },
    });

    for (const p of breakdown.participants) {
      if (p.participantId === avneesh.id || p.totalPaise <= 0) continue;
      await prisma.settlement.create({
        data: {
          roomId: sampleRoom.id,
          payerId: p.participantId,
          payeeId: avneesh.id,
          amountPaise: p.totalPaise,
          status: p.participantId === rahul.id ? 'CONFIRMED' : 'PENDING',
          confirmedAt: p.participantId === rahul.id ? new Date() : null,
        },
      });
    }
  }

  console.log('Seed completed! Demo login: avneesh@splitbite.demo / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
