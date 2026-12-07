import {
  generateUpiLink,
  type BillBreakdownDTO,
  type BillSnapshotDTO,
  type CartItemDTO,
  type CustomizationOption,
  type ParticipantDTO,
  type RoomDTO,
  type SettlementDTO,
} from '@splitbite/shared';
import type {
  BillSnapshot,
  CartItem,
  CartItemShare,
  OrderRoom,
  RoomParticipant,
  Settlement,
  User,
} from '@prisma/client';

export type FullRoomRecord = OrderRoom & {
  host: Pick<User, 'id' | 'name' | 'upiId'>;
  participants: Array<RoomParticipant & { user: Pick<User, 'id' | 'name' | 'upiId'> }>;
  items: Array<
    CartItem & {
      addedBy: Pick<User, 'id' | 'name'>;
      shares: CartItemShare[];
    }
  >;
};

export function mapRoomToDTO(room: FullRoomRecord): RoomDTO {
  const participants: ParticipantDTO[] = room.participants.map((p) => ({
    id: p.id,
    userId: p.userId,
    name: p.user.name,
    upiId: p.user.upiId,
    role: p.role,
    joinedAt: p.joinedAt.toISOString(),
  }));

  const items: CartItemDTO[] = room.items.map((item) => ({
    id: item.id,
    roomId: item.roomId,
    addedById: item.addedById,
    addedByName: item.addedBy.name,
    externalItemId: item.externalItemId,
    name: item.name,
    unitPricePaise: item.unitPricePaise,
    quantity: item.quantity,
    customizations: Array.isArray(item.customizationsJson)
      ? (item.customizationsJson as unknown as CustomizationOption[])
      : [],
    notes: item.notes,
    isShared: item.isShared,
    shares: item.shares.map((s) => ({
      participantId: s.participantId,
      weight: s.weight,
    })),
    createdAt: item.createdAt.toISOString(),
  }));

  return {
    id: room.id,
    code: room.code,
    hostId: room.hostId,
    hostName: room.host.name,
    hostUpiId: room.host.upiId,
    restaurantId: room.restaurantId,
    restaurantName: room.restaurantName,
    dataSource: room.dataSource,
    status: room.status,
    feeSplitMode: room.feeSplitMode,
    deliveryFeePaise: room.deliveryFeePaise,
    packagingFeePaise: room.packagingFeePaise,
    platformFeePaise: room.platformFeePaise,
    taxTotalPaise: room.taxTotalPaise,
    discountTotalPaise: room.discountTotalPaise,
    appliedCouponCode: room.appliedCouponCode,
    createdAt: room.createdAt.toISOString(),
    lockedAt: room.lockedAt ? room.lockedAt.toISOString() : null,
    expiresAt: room.expiresAt.toISOString(),
    participants,
    items,
  };
}

export function mapSnapshotToDTO(snapshot: BillSnapshot): BillSnapshotDTO {
  return {
    id: snapshot.id,
    roomId: snapshot.roomId,
    version: snapshot.version,
    subtotalPaise: snapshot.subtotalPaise,
    grandTotalPaise: snapshot.grandTotalPaise,
    breakdown: snapshot.breakdownJson as unknown as BillBreakdownDTO,
    createdAt: snapshot.createdAt.toISOString(),
  };
}

export type FullSettlementRecord = Settlement & {
  payer: Pick<User, 'id' | 'name'>;
  payee: Pick<User, 'id' | 'name' | 'upiId'>;
  room: Pick<OrderRoom, 'code'>;
};

export function mapSettlementToDTO(s: FullSettlementRecord): SettlementDTO {
  return {
    id: s.id,
    roomId: s.roomId,
    payerId: s.payerId,
    payerName: s.payer.name,
    payeeId: s.payeeId,
    payeeName: s.payee.name,
    payeeUpiId: s.payee.upiId,
    amountPaise: s.amountPaise,
    status: s.status,
    upiRef: s.upiRef,
    upiLink: generateUpiLink({
      upiId: s.payee.upiId,
      payeeName: s.payee.name,
      amountPaise: s.amountPaise,
      roomCode: s.room.code,
    }),
    claimedAt: s.claimedAt ? s.claimedAt.toISOString() : null,
    confirmedAt: s.confirmedAt ? s.confirmedAt.toISOString() : null,
  };
}
