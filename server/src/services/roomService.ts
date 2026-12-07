import crypto from 'node:crypto';
import {
  calculateBillBreakdown,
  type BillBreakdownDTO,
  type CustomizationOption,
  type FeeSplitMode,
  type RoomDTO,
} from '@splitbite/shared';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { DemoFoodProvider } from '../providers/DemoFoodProvider.js';
import { getFoodProvider } from '../providers/providerFactory.js';
import { AppError } from '../utils/errors.js';
import {
  mapRoomToDTO,
  mapSettlementToDTO,
  mapSnapshotToDTO,
  type FullRoomRecord,
} from './roomMapper.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

const roomInclude = {
  host: { select: { id: true, name: true, upiId: true } },
  participants: {
    orderBy: { joinedAt: 'asc' as const },
    include: { user: { select: { id: true, name: true, upiId: true } } },
  },
  items: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      addedBy: { select: { id: true, name: true } },
      shares: true,
    },
  },
};

export async function getFullRoomByCode(code: string): Promise<FullRoomRecord> {
  const room = await prisma.orderRoom.findUnique({
    where: { code: code.toUpperCase() },
    include: roomInclude,
  });
  if (!room) {
    throw new AppError(404, 'Order room not found', 'ROOM_NOT_FOUND');
  }
  return room;
}

export async function assertParticipant(roomId: string, userId: string) {
  const membership = await prisma.roomParticipant.findUnique({
    where: { roomId_userId: { roomId, userId } },
  });
  if (!membership) {
    throw new AppError(403, 'You are not a participant of this room', 'NOT_PARTICIPANT');
  }
  return membership;
}

export async function assertHost(roomId: string, userId: string) {
  const room = await prisma.orderRoom.findUnique({
    where: { id: roomId },
    select: { hostId: true },
  });
  if (!room) {
    throw new AppError(404, 'Room not found', 'ROOM_NOT_FOUND');
  }
  if (room.hostId !== userId) {
    throw new AppError(403, 'Only the room host can perform this action', 'HOST_ONLY');
  }
}

export async function createRoom(params: {
  hostId: string;
  restaurantId: string;
  feeSplitMode: FeeSplitMode;
}): Promise<RoomDTO> {
  const provider = getFoodProvider();
  const { restaurant } = await provider.getRestaurant(params.restaurantId);
  if (!restaurant) {
    throw new AppError(404, 'Selected restaurant was not found', 'RESTAURANT_NOT_FOUND');
  }

  let code = generateRoomCode(8);
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await prisma.orderRoom.findUnique({ where: { code } });
    if (!existing) break;
    code = generateRoomCode(8);
  }

  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000); // 12h expiry

  const room = await prisma.orderRoom.create({
    data: {
      code,
      hostId: params.hostId,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      dataSource: provider.mode === 'live' ? 'SWIGGY_MCP' : 'DEMO',
      status: 'OPEN',
      feeSplitMode: params.feeSplitMode,
      expiresAt,
      participants: {
        create: {
          userId: params.hostId,
          role: 'HOST',
        },
      },
    },
    include: roomInclude,
  });

  return mapRoomToDTO(room);
}

export async function joinRoomByCode(code: string, userId: string): Promise<{
  room: RoomDTO;
  newlyJoined: boolean;
}> {
  const room = await getFullRoomByCode(code);

  if (room.status === 'CANCELLED') {
    throw new AppError(400, 'This order room has been cancelled', 'ROOM_CANCELLED');
  }
  if (room.expiresAt < new Date() && room.status === 'OPEN') {
    throw new AppError(400, 'This order room has expired', 'ROOM_EXPIRED');
  }

  const existing = room.participants.find((p) => p.userId === userId);
  if (existing) {
    return { room: mapRoomToDTO(room), newlyJoined: false };
  }

  if (room.status !== 'OPEN') {
    throw new AppError(
      400,
      'This room is already locked or finalized and cannot accept new participants',
      'ROOM_NOT_OPEN',
    );
  }

  await prisma.roomParticipant.create({
    data: {
      roomId: room.id,
      userId,
      role: 'MEMBER',
    },
  });

  const updated = await getFullRoomByCode(code);
  return { room: mapRoomToDTO(updated), newlyJoined: true };
}

export async function recalculateRoomCharges(roomId: string): Promise<FullRoomRecord> {
  const room = await prisma.orderRoom.findUnique({
    where: { id: roomId },
    include: roomInclude,
  });
  if (!room) throw new AppError(404, 'Room not found', 'ROOM_NOT_FOUND');

  const provider = getFoodProvider();
  const quote = await provider.quoteOrder(
    room.restaurantId,
    room.items.map((item) => ({
      externalItemId: item.externalItemId,
      quantity: item.quantity,
      customizations: Array.isArray(item.customizationsJson)
        ? (item.customizationsJson as Array<{ groupName: string; optionName: string }>)
        : [],
    })),
    room.appliedCouponCode,
  );

  const updated = await prisma.orderRoom.update({
    where: { id: roomId },
    data: {
      taxTotalPaise: quote.taxTotalPaise,
      deliveryFeePaise: quote.deliveryFeePaise,
      packagingFeePaise: quote.packagingFeePaise,
      platformFeePaise: quote.platformFeePaise,
      discountTotalPaise: quote.discountTotalPaise,
      appliedCouponCode: quote.appliedCouponCode,
    },
    include: roomInclude,
  });

  return updated;
}

export async function addCartItem(params: {
  roomCode: string;
  userId: string;
  externalItemId: string;
  quantity: number;
  customizations: Array<{ groupName: string; optionName: string }>;
  notes?: string | null;
  isShared: boolean;
  shares?: Array<{ participantId: string; weight: number }>;
  clientRequestId?: string;
}): Promise<RoomDTO> {
  const room = await getFullRoomByCode(params.roomCode);
  await assertParticipant(room.id, params.userId);

  if (room.status !== 'OPEN') {
    throw new AppError(400, 'Cart is locked. Host must unlock it to make changes.', 'ROOM_LOCKED');
  }

  // Idempotency check
  if (params.clientRequestId) {
    const duplicate = await prisma.cartItem.findUnique({
      where: {
        roomId_clientRequestId: {
          roomId: room.id,
          clientRequestId: params.clientRequestId,
        },
      },
    });
    if (duplicate) {
      return mapRoomToDTO(room);
    }
  }

  // Authoritative price lookup from FoodProvider (never trust client prices)
  const provider = getFoodProvider();
  let itemName = '';
  let unitPricePaise = 0;
  let resolvedCustomizations: CustomizationOption[] = [];

  if (provider instanceof DemoFoodProvider) {
    const resolved = provider.resolveItemPricePaise(
      room.restaurantId,
      params.externalItemId,
      params.customizations,
    );
    if (!resolved) {
      throw new AppError(404, 'Menu item not found for this restaurant', 'ITEM_NOT_FOUND');
    }
    itemName = resolved.item.name;
    unitPricePaise = resolved.unitPricePaise;
    resolvedCustomizations = resolved.resolvedCustomizations;
  } else {
    const menu = await provider.getMenu(room.restaurantId);
    const found = menu.items.find((m) => m.id === params.externalItemId);
    if (!found) {
      throw new AppError(404, 'Menu item not found for this restaurant', 'ITEM_NOT_FOUND');
    }
    itemName = found.name;
    unitPricePaise = found.pricePaise;
    resolvedCustomizations = params.customizations.map((c) => {
      const grp = found.customizations?.find((g) => g.groupName === c.groupName);
      const opt = grp?.options.find((o) => o.name === c.optionName);
      const pricePaise = opt?.pricePaise ?? 0;
      unitPricePaise += pricePaise;
      return { groupName: c.groupName, optionName: c.optionName, pricePaise };
    });
  }

  const participantIds = new Set(room.participants.map((p) => p.userId));
  const validShares =
    params.isShared && params.shares
      ? params.shares.filter((s) => participantIds.has(s.participantId) && s.weight > 0)
      : [];

  await prisma.$transaction(async (tx) => {
    const freshRoom = await tx.orderRoom.findUnique({
      where: { id: room.id },
      select: { status: true },
    });
    if (!freshRoom || freshRoom.status !== 'OPEN') {
      throw new AppError(400, 'Cart was locked before item could be added', 'ROOM_LOCKED');
    }

    await tx.cartItem.create({
      data: {
        roomId: room.id,
        addedById: params.userId,
        externalItemId: params.externalItemId,
        name: itemName,
        unitPricePaise,
        quantity: params.quantity,
        customizationsJson: resolvedCustomizations as unknown as Prisma.InputJsonValue,
        notes: params.notes ?? null,
        isShared: params.isShared && validShares.length > 0,
        clientRequestId: params.clientRequestId ?? null,
        shares:
          params.isShared && validShares.length > 0
            ? {
                create: validShares.map((s) => ({
                  participantId: s.participantId,
                  weight: s.weight,
                })),
              }
            : undefined,
      },
    });
  });

  const updated = await recalculateRoomCharges(room.id);
  return mapRoomToDTO(updated);
}

export async function updateCartItem(params: {
  roomCode: string;
  itemId: string;
  userId: string;
  quantity?: number;
  notes?: string | null;
  isShared?: boolean;
  shares?: Array<{ participantId: string; weight: number }>;
}): Promise<RoomDTO> {
  const room = await getFullRoomByCode(params.roomCode);
  const membership = await assertParticipant(room.id, params.userId);

  if (room.status !== 'OPEN') {
    throw new AppError(400, 'Cart is locked', 'ROOM_LOCKED');
  }

  const item = room.items.find((i) => i.id === params.itemId);
  if (!item) {
    throw new AppError(404, 'Cart item not found', 'ITEM_NOT_FOUND');
  }

  if (item.addedById !== params.userId && membership.role !== 'HOST') {
    throw new AppError(403, 'You can only modify your own items', 'FORBIDDEN');
  }

  const participantIds = new Set(room.participants.map((p) => p.userId));

  await prisma.$transaction(async (tx) => {
    if (params.shares !== undefined || params.isShared !== undefined) {
      await tx.cartItemShare.deleteMany({ where: { cartItemId: item.id } });
      const nextShared = params.isShared ?? item.isShared;
      const validShares =
        nextShared && params.shares
          ? params.shares.filter((s) => participantIds.has(s.participantId) && s.weight > 0)
          : [];

      if (nextShared && validShares.length > 0) {
        await tx.cartItemShare.createMany({
          data: validShares.map((s) => ({
            cartItemId: item.id,
            participantId: s.participantId,
            weight: s.weight,
          })),
        });
      }

      await tx.cartItem.update({
        where: { id: item.id },
        data: {
          quantity: params.quantity ?? item.quantity,
          notes: params.notes !== undefined ? params.notes : item.notes,
          isShared: nextShared && validShares.length > 0,
        },
      });
    } else {
      await tx.cartItem.update({
        where: { id: item.id },
        data: {
          quantity: params.quantity ?? item.quantity,
          notes: params.notes !== undefined ? params.notes : item.notes,
        },
      });
    }
  });

  const updated = await recalculateRoomCharges(room.id);
  return mapRoomToDTO(updated);
}

export async function removeCartItem(params: {
  roomCode: string;
  itemId: string;
  userId: string;
}): Promise<RoomDTO> {
  const room = await getFullRoomByCode(params.roomCode);
  const membership = await assertParticipant(room.id, params.userId);

  if (room.status !== 'OPEN') {
    throw new AppError(400, 'Cart is locked', 'ROOM_LOCKED');
  }

  const item = room.items.find((i) => i.id === params.itemId);
  if (!item) {
    throw new AppError(404, 'Cart item not found', 'ITEM_NOT_FOUND');
  }

  if (item.addedById !== params.userId && membership.role !== 'HOST') {
    throw new AppError(403, 'You can only remove your own items', 'FORBIDDEN');
  }

  await prisma.cartItem.delete({ where: { id: item.id } });
  const updated = await recalculateRoomCharges(room.id);
  return mapRoomToDTO(updated);
}

export async function updateRoomSettings(params: {
  roomCode: string;
  userId: string;
  feeSplitMode?: FeeSplitMode;
  couponCode?: string | null;
}): Promise<RoomDTO> {
  const room = await getFullRoomByCode(params.roomCode);
  await assertHost(room.id, params.userId);

  if (room.status !== 'OPEN' && room.status !== 'LOCKED') {
    throw new AppError(400, 'Cannot modify settings after order finalization', 'ROOM_FINALIZED');
  }

  await prisma.orderRoom.update({
    where: { id: room.id },
    data: {
      feeSplitMode: params.feeSplitMode ?? room.feeSplitMode,
      appliedCouponCode:
        params.couponCode !== undefined
          ? params.couponCode
            ? params.couponCode.trim().toUpperCase()
            : null
          : room.appliedCouponCode,
    },
  });

  const updated = await recalculateRoomCharges(room.id);
  return mapRoomToDTO(updated);
}

export async function lockRoom(roomCode: string, userId: string): Promise<RoomDTO> {
  const room = await getFullRoomByCode(roomCode);
  await assertHost(room.id, userId);

  if (room.status !== 'OPEN') {
    throw new AppError(400, 'Room is not open', 'INVALID_ROOM_STATE');
  }
  if (room.items.length === 0) {
    throw new AppError(400, 'Cannot lock an empty cart', 'EMPTY_CART');
  }

  await prisma.orderRoom.update({
    where: { id: room.id },
    data: { status: 'LOCKED', lockedAt: new Date() },
  });

  const updated = await recalculateRoomCharges(room.id);
  return mapRoomToDTO(updated);
}

export async function unlockRoom(roomCode: string, userId: string): Promise<RoomDTO> {
  const room = await getFullRoomByCode(roomCode);
  await assertHost(room.id, userId);

  if (room.status !== 'LOCKED') {
    throw new AppError(400, 'Only a locked room can be unlocked', 'INVALID_ROOM_STATE');
  }

  const updated = await prisma.orderRoom.update({
    where: { id: room.id },
    data: { status: 'OPEN', lockedAt: null },
    include: roomInclude,
  });

  return mapRoomToDTO(updated);
}

export async function cancelRoom(roomCode: string, userId: string): Promise<RoomDTO> {
  const room = await getFullRoomByCode(roomCode);
  await assertHost(room.id, userId);

  if (room.status === 'ORDERED' || room.status === 'SETTLED') {
    throw new AppError(400, 'Cannot cancel a finalized order', 'ROOM_FINALIZED');
  }

  const updated = await prisma.orderRoom.update({
    where: { id: room.id },
    data: { status: 'CANCELLED' },
    include: roomInclude,
  });

  return mapRoomToDTO(updated);
}

export function computeBreakdownForRoom(room: FullRoomRecord): BillBreakdownDTO {
  return calculateBillBreakdown({
    participants: room.participants.map((p) => ({
      participantId: p.userId,
      name: p.user.name,
      upiId: p.user.upiId,
    })),
    items: room.items.map((item) => ({
      itemId: item.id,
      name: item.name,
      addedById: item.addedById,
      unitPricePaise: item.unitPricePaise,
      quantity: item.quantity,
      isShared: item.isShared,
      shares: item.shares.map((s) => ({
        participantId: s.participantId,
        weight: s.weight,
      })),
    })),
    charges: {
      taxTotalPaise: room.taxTotalPaise,
      deliveryFeePaise: room.deliveryFeePaise,
      packagingFeePaise: room.packagingFeePaise,
      platformFeePaise: room.platformFeePaise,
      discountTotalPaise: room.discountTotalPaise,
    },
    feeSplitMode: room.feeSplitMode,
  });
}

export async function finalizeOrder(roomCode: string, userId: string) {
  const room = await getFullRoomByCode(roomCode);
  await assertHost(room.id, userId);

  if (room.status === 'ORDERED' || room.status === 'SETTLED') {
    throw new AppError(409, 'Order has already been finalized', 'ALREADY_FINALIZED');
  }
  if (room.status !== 'LOCKED') {
    throw new AppError(400, 'Lock the cart before finalizing the order', 'ROOM_NOT_LOCKED');
  }
  if (room.items.length === 0) {
    throw new AppError(400, 'Cannot finalize an empty cart', 'EMPTY_CART');
  }

  // Refresh provider quote before finalizing
  const refreshedRoom = await recalculateRoomCharges(room.id);
  const breakdown = computeBreakdownForRoom(refreshedRoom);

  const provider = getFoodProvider();
  const handoff = await provider.placeOrder({
    roomCode: refreshedRoom.code,
    restaurantId: refreshedRoom.restaurantId,
    grandTotalPaise: breakdown.grandTotalPaise,
    items: refreshedRoom.items.map((i) => ({
      externalItemId: i.externalItemId,
      quantity: i.quantity,
    })),
  });

  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.orderRoom.findUnique({
      where: { id: refreshedRoom.id },
      select: { status: true },
    });
    if (!current || current.status !== 'LOCKED') {
      throw new AppError(409, 'Room state changed concurrently', 'CONFLICT');
    }

    const updatedRoom = await tx.orderRoom.update({
      where: { id: refreshedRoom.id },
      data: { status: 'ORDERED' },
      include: roomInclude,
    });

    const snapshot = await tx.billSnapshot.create({
      data: {
        roomId: refreshedRoom.id,
        version: 1,
        subtotalPaise: breakdown.subtotalPaise,
        grandTotalPaise: breakdown.grandTotalPaise,
        breakdownJson: breakdown as unknown as Prisma.InputJsonValue,
      },
    });

    // Generate settlements for each non-host participant owing > 0 paise
    const settlementCreates = breakdown.participants
      .filter((p) => p.participantId !== refreshedRoom.hostId && p.totalPaise > 0)
      .map((p) => ({
        roomId: refreshedRoom.id,
        payerId: p.participantId,
        payeeId: refreshedRoom.hostId,
        amountPaise: p.totalPaise,
        status: 'PENDING' as const,
      }));

    if (settlementCreates.length > 0) {
      await tx.settlement.createMany({ data: settlementCreates });
    }

    const settlements = await tx.settlement.findMany({
      where: { roomId: refreshedRoom.id },
      include: {
        payer: { select: { id: true, name: true } },
        payee: { select: { id: true, name: true, upiId: true } },
        room: { select: { code: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return {
      room: mapRoomToDTO(updatedRoom),
      snapshot: mapSnapshotToDTO(snapshot),
      settlements: settlements.map(mapSettlementToDTO),
      handoff,
    };
  });

  return result;
}

export async function claimSettlement(params: {
  settlementId: string;
  userId: string;
  upiRef?: string;
}) {
  const settlement = await prisma.settlement.findUnique({
    where: { id: params.settlementId },
    include: {
      payer: { select: { id: true, name: true } },
      payee: { select: { id: true, name: true, upiId: true } },
      room: { select: { code: true } },
    },
  });

  if (!settlement) {
    throw new AppError(404, 'Settlement record not found', 'SETTLEMENT_NOT_FOUND');
  }
  if (settlement.payerId !== params.userId) {
    throw new AppError(403, 'Only the payer can claim this payment', 'FORBIDDEN');
  }
  if (settlement.status === 'CONFIRMED') {
    throw new AppError(400, 'This settlement is already confirmed', 'ALREADY_CONFIRMED');
  }

  const updated = await prisma.settlement.update({
    where: { id: settlement.id },
    data: {
      status: 'CLAIMED_PAID',
      upiRef: params.upiRef?.trim() || null,
      claimedAt: new Date(),
    },
    include: {
      payer: { select: { id: true, name: true } },
      payee: { select: { id: true, name: true, upiId: true } },
      room: { select: { code: true } },
    },
  });

  return mapSettlementToDTO(updated);
}

export async function confirmSettlement(params: { settlementId: string; userId: string }) {
  const settlement = await prisma.settlement.findUnique({
    where: { id: params.settlementId },
  });
  if (!settlement) {
    throw new AppError(404, 'Settlement record not found', 'SETTLEMENT_NOT_FOUND');
  }
  if (settlement.payeeId !== params.userId) {
    throw new AppError(403, 'Only the host/payee can confirm receipt', 'FORBIDDEN');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const s = await tx.settlement.update({
      where: { id: settlement.id },
      data: {
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      },
      include: {
        payer: { select: { id: true, name: true } },
        payee: { select: { id: true, name: true, upiId: true } },
        room: { select: { code: true } },
      },
    });

    const remaining = await tx.settlement.count({
      where: { roomId: settlement.roomId, status: { not: 'CONFIRMED' } },
    });

    if (remaining === 0) {
      await tx.orderRoom.update({
        where: { id: settlement.roomId },
        data: { status: 'SETTLED' },
      });
    }

    return s;
  });

  return mapSettlementToDTO(updated);
}

export async function disputeSettlement(params: { settlementId: string; userId: string }) {
  const settlement = await prisma.settlement.findUnique({
    where: { id: params.settlementId },
  });
  if (!settlement) {
    throw new AppError(404, 'Settlement record not found', 'SETTLEMENT_NOT_FOUND');
  }
  if (settlement.payeeId !== params.userId) {
    throw new AppError(403, 'Only the host/payee can dispute a payment claim', 'FORBIDDEN');
  }
  if (settlement.status === 'CONFIRMED') {
    throw new AppError(400, 'Cannot dispute an already confirmed settlement', 'ALREADY_CONFIRMED');
  }

  const updated = await prisma.settlement.update({
    where: { id: settlement.id },
    data: { status: 'DISPUTED' },
    include: {
      payer: { select: { id: true, name: true } },
      payee: { select: { id: true, name: true, upiId: true } },
      room: { select: { code: true } },
    },
  });

  return mapSettlementToDTO(updated);
}
