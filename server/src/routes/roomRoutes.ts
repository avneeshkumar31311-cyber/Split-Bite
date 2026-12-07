import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  addCartItemSchema,
  createRoomSchema,
  joinRoomSchema,
  updateCartItemSchema,
  updateRoomSettingsSchema,
} from '@splitbite/shared';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  mapRoomToDTO,
  mapSettlementToDTO,
  mapSnapshotToDTO,
} from '../services/roomMapper.js';
import {
  addCartItem,
  assertParticipant,
  cancelRoom,
  computeBreakdownForRoom,
  createRoom,
  finalizeOrder,
  getFullRoomByCode,
  joinRoomByCode,
  lockRoom,
  removeCartItem,
  unlockRoom,
  updateCartItem,
  updateRoomSettings,
} from '../services/roomService.js';
import { getIO, getOnlineUserIds } from '../sockets/socketServer.js';
import { AppError } from '../utils/errors.js';

export const roomRouter = Router();

const joinLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: { message: 'Too many join attempts, please wait a minute.', code: 'RATE_LIMITED' } },
});

roomRouter.use(requireAuth);

// List active sessions for the current user
roomRouter.get('/active', async (req, res, next) => {
  try {
    const rooms = await prisma.orderRoom.findMany({
      where: {
        status: { in: ['OPEN', 'LOCKED', 'ORDERED'] },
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
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ ok: true, data: { rooms: rooms.map(mapRoomToDTO) } });
  } catch (err) {
    next(err);
  }
});

// Create a new group ordering room
roomRouter.post('/', validateBody(createRoomSchema), async (req, res, next) => {
  try {
    const room = await createRoom({
      hostId: req.user!.id,
      restaurantId: req.body.restaurantId,
      feeSplitMode: req.body.feeSplitMode,
    });
    res.status(201).json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Join an existing room by code
roomRouter.post('/join', joinLimiter, validateBody(joinRoomSchema), async (req, res, next) => {
  try {
    const { room, newlyJoined } = await joinRoomByCode(req.body.code, req.user!.id);

    if (newlyJoined) {
      const joinedParticipant = room.participants.find((p) => p.userId === req.user!.id);
      if (joinedParticipant) {
        getIO()
          ?.to(`room:${room.code}`)
          .emit('participant:joined', {
            participant: joinedParticipant,
            onlineUserIds: getOnlineUserIds(room.code),
          });
        getIO()
          ?.to(`room:${room.code}`)
          .emit('cart:updated', { items: room.items, room });
      }
    }

    res.json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Get room state
roomRouter.get('/:code', async (req, res, next) => {
  try {
    const fullRoom = await getFullRoomByCode(req.params.code);
    await assertParticipant(fullRoom.id, req.user!.id);
    res.json({
      ok: true,
      data: {
        room: mapRoomToDTO(fullRoom),
        onlineUserIds: getOnlineUserIds(fullRoom.code),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Update room settings (host only)
roomRouter.patch('/:code/settings', validateBody(updateRoomSettingsSchema), async (req, res, next) => {
  try {
    const room = await updateRoomSettings({
      roomCode: String(req.params.code),
      userId: req.user!.id,
      feeSplitMode: req.body.feeSplitMode,
      couponCode: req.body.couponCode,
    });

    getIO()?.to(`room:${room.code}`).emit('cart:updated', { items: room.items, room });
    res.json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Lock room (host only)
roomRouter.post('/:code/lock', async (req, res, next) => {
  try {
    const room = await lockRoom(req.params.code, req.user!.id);
    getIO()?.to(`room:${room.code}`).emit('room:locked', { room });
    res.json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Unlock room (host only)
roomRouter.post('/:code/unlock', async (req, res, next) => {
  try {
    const room = await unlockRoom(req.params.code, req.user!.id);
    getIO()?.to(`room:${room.code}`).emit('room:unlocked', { room });
    res.json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Cancel room (host only)
roomRouter.post('/:code/cancel', async (req, res, next) => {
  try {
    const room = await cancelRoom(req.params.code, req.user!.id);
    getIO()?.to(`room:${room.code}`).emit('room:cancelled', { roomId: room.id, code: room.code });
    res.json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Add cart item
roomRouter.post('/:code/items', validateBody(addCartItemSchema), async (req, res, next) => {
  try {
    const room = await addCartItem({
      roomCode: req.params.code,
      userId: req.user!.id,
      ...req.body,
    });
    getIO()?.to(`room:${room.code}`).emit('cart:updated', { items: room.items, room });
    res.status(201).json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Update cart item
roomRouter.patch('/:code/items/:itemId', validateBody(updateCartItemSchema), async (req, res, next) => {
  try {
    const room = await updateCartItem({
      roomCode: req.params.code,
      itemId: req.params.itemId,
      userId: req.user!.id,
      ...req.body,
    });
    getIO()?.to(`room:${room.code}`).emit('cart:updated', { items: room.items, room });
    res.json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Remove cart item
roomRouter.delete('/:code/items/:itemId', async (req, res, next) => {
  try {
    const room = await removeCartItem({
      roomCode: req.params.code,
      itemId: req.params.itemId,
      userId: req.user!.id,
    });
    getIO()?.to(`room:${room.code}`).emit('cart:updated', { items: room.items, room });
    res.json({ ok: true, data: { room } });
  } catch (err) {
    next(err);
  }
});

// Preview deterministic bill breakdown
roomRouter.get('/:code/bill/preview', async (req, res, next) => {
  try {
    const fullRoom = await getFullRoomByCode(req.params.code);
    await assertParticipant(fullRoom.id, req.user!.id);
    const breakdown = computeBreakdownForRoom(fullRoom);
    res.json({ ok: true, data: { breakdown } });
  } catch (err) {
    next(err);
  }
});

// Finalize order & create immutable BillSnapshot + Settlements (host only)
roomRouter.post('/:code/bill/finalize', async (req, res, next) => {
  try {
    const result = await finalizeOrder(req.params.code, req.user!.id);
    getIO()?.to(`room:${result.room.code}`).emit('bill:finalized', {
      room: result.room,
      snapshot: result.snapshot,
      settlements: result.settlements,
    });
    res.status(201).json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

// Get persisted BillSnapshot
roomRouter.get('/:code/bill/snapshot', async (req, res, next) => {
  try {
    const fullRoom = await getFullRoomByCode(req.params.code);
    await assertParticipant(fullRoom.id, req.user!.id);
    const snapshot = await prisma.billSnapshot.findFirst({
      where: { roomId: fullRoom.id },
      orderBy: { version: 'desc' },
    });
    if (!snapshot) {
      throw new AppError(404, 'Bill has not been finalized yet', 'SNAPSHOT_NOT_FOUND');
    }
    res.json({ ok: true, data: { snapshot: mapSnapshotToDTO(snapshot) } });
  } catch (err) {
    next(err);
  }
});

// Get settlements for room
roomRouter.get('/:code/settlements', async (req, res, next) => {
  try {
    const fullRoom = await getFullRoomByCode(req.params.code);
    await assertParticipant(fullRoom.id, req.user!.id);
    const settlements = await prisma.settlement.findMany({
      where: { roomId: fullRoom.id },
      include: {
        payer: { select: { id: true, name: true } },
        payee: { select: { id: true, name: true, upiId: true } },
        room: { select: { code: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ ok: true, data: { settlements: settlements.map(mapSettlementToDTO) } });
  } catch (err) {
    next(err);
  }
});
