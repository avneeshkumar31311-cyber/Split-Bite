import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import {
  mapRoomToDTO,
  mapSettlementToDTO,
  mapSnapshotToDTO,
} from '../services/roomMapper.js';
import { assertParticipant, getFullRoomByCode } from '../services/roomService.js';

export const historyRouter = Router();

historyRouter.use(requireAuth);

historyRouter.get('/', async (req, res, next) => {
  try {
    const rooms = await prisma.orderRoom.findMany({
      where: {
        participants: { some: { userId: req.user!.id } },
      },
      include: {
        host: { select: { id: true, name: true, upiId: true } },
        participants: {
          include: { user: { select: { id: true, name: true, upiId: true } } },
        },
        items: {
          include: {
            addedBy: { select: { id: true, name: true } },
            shares: true,
          },
        },
        billSnapshots: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        settlements: {
          include: {
            payer: { select: { id: true, name: true } },
            payee: { select: { id: true, name: true, upiId: true } },
            room: { select: { code: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const orders = rooms.map((r) => ({
      room: mapRoomToDTO(r),
      snapshot: r.billSnapshots[0] ? mapSnapshotToDTO(r.billSnapshots[0]) : null,
      settlements: r.settlements.map(mapSettlementToDTO),
    }));

    res.json({ ok: true, data: { orders } });
  } catch (err) {
    next(err);
  }
});

historyRouter.get('/:code', async (req, res, next) => {
  try {
    const fullRoom = await getFullRoomByCode(req.params.code);
    await assertParticipant(fullRoom.id, req.user!.id);

    const [snapshot, settlements] = await Promise.all([
      prisma.billSnapshot.findFirst({
        where: { roomId: fullRoom.id },
        orderBy: { version: 'desc' },
      }),
      prisma.settlement.findMany({
        where: { roomId: fullRoom.id },
        include: {
          payer: { select: { id: true, name: true } },
          payee: { select: { id: true, name: true, upiId: true } },
          room: { select: { code: true } },
        },
      }),
    ]);

    res.json({
      ok: true,
      data: {
        room: mapRoomToDTO(fullRoom),
        snapshot: snapshot ? mapSnapshotToDTO(snapshot) : null,
        settlements: settlements.map(mapSettlementToDTO),
      },
    });
  } catch (err) {
    next(err);
  }
});
