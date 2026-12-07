import { Router } from 'express';
import { claimSettlementSchema, disputeSettlementSchema } from '@splitbite/shared';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  claimSettlement,
  confirmSettlement,
  disputeSettlement,
} from '../services/roomService.js';
import { getIO } from '../sockets/socketServer.js';

export const settlementRouter = Router();

settlementRouter.use(requireAuth);

async function emitSettlementUpdate(roomId: string, settlement: ReturnType<typeof Object>) {
  const room = await prisma.orderRoom.findUnique({
    where: { id: roomId },
    select: { code: true },
  });
  if (room) {
    getIO()?.to(`room:${room.code}`).emit('settlement:updated', {
      settlement: settlement as never,
    });
  }
}

settlementRouter.post(
  '/:id/claim',
  validateBody(claimSettlementSchema),
  async (req, res, next) => {
    try {
      const settlement = await claimSettlement({
        settlementId: String(req.params.id),
        userId: req.user!.id,
        upiRef: req.body.upiRef,
      });
      await emitSettlementUpdate(settlement.roomId, settlement);
      res.json({ ok: true, data: { settlement } });
    } catch (err) {
      next(err);
    }
  },
);

settlementRouter.post('/:id/confirm', async (req, res, next) => {
  try {
    const settlement = await confirmSettlement({
      settlementId: req.params.id,
      userId: req.user!.id,
    });
    await emitSettlementUpdate(settlement.roomId, settlement);
    res.json({ ok: true, data: { settlement } });
  } catch (err) {
    next(err);
  }
});

settlementRouter.post(
  '/:id/dispute',
  validateBody(disputeSettlementSchema),
  async (req, res, next) => {
    try {
      const settlement = await disputeSettlement({
        settlementId: String(req.params.id),
        userId: req.user!.id,
      });
      await emitSettlementUpdate(settlement.roomId, settlement);
      res.json({ ok: true, data: { settlement } });
    } catch (err) {
      next(err);
    }
  },
);
