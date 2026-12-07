export type RoomStatus = 'OPEN' | 'LOCKED' | 'ORDERED' | 'SETTLED' | 'CANCELLED';
export type FeeSplitMode = 'PROPORTIONAL' | 'EQUAL';
export type ParticipantRole = 'HOST' | 'MEMBER';
export type SettlementStatus = 'PENDING' | 'CLAIMED_PAID' | 'CONFIRMED' | 'DISPUTED';
export type ProviderMode = 'demo' | 'live';

export interface UserDTO {
  id: string;
  name: string;
  email: string | null;
  upiId: string | null;
  isGuest: boolean;
  createdAt: string;
}

export interface CustomizationOption {
  groupName: string;
  optionName: string;
  pricePaise: number;
}

export interface MenuItemDTO {
  id: string;
  restaurantId: string;
  category: string;
  name: string;
  description: string;
  pricePaise: number;
  isVeg: boolean;
  imageUrl?: string;
  customizations?: Array<{
    groupName: string;
    required: boolean;
    options: Array<{ name: string; pricePaise: number }>;
  }>;
}

export interface RestaurantDTO {
  id: string;
  name: string;
  cuisines: string[];
  rating: number | null;
  deliveryTimeMinutes: number | null;
  costForTwoPaise: number;
  imageUrl?: string;
  isVegOnly: boolean;
  area: string;
}

export interface ProviderMeta {
  mode: ProviderMode;
  sourceLabel: string;
  warning?: string;
}

export interface OrderQuoteDTO {
  restaurantId: string;
  itemsSubtotalPaise: number;
  taxTotalPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  platformFeePaise: number;
  discountTotalPaise: number;
  grandTotalPaise: number;
  appliedCouponCode: string | null;
  meta: ProviderMeta;
}

export interface CartItemShareDTO {
  participantId: string;
  weight: number;
}

export interface CartItemDTO {
  id: string;
  roomId: string;
  addedById: string;
  addedByName: string;
  externalItemId: string;
  name: string;
  unitPricePaise: number;
  quantity: number;
  customizations: CustomizationOption[];
  notes: string | null;
  isShared: boolean;
  shares: CartItemShareDTO[];
  createdAt: string;
}

export interface ParticipantDTO {
  id: string; // RoomParticipant.id
  userId: string;
  name: string;
  upiId: string | null;
  role: ParticipantRole;
  isOnline?: boolean;
  joinedAt: string;
}

export interface RoomDTO {
  id: string;
  code: string;
  hostId: string;
  hostName: string;
  hostUpiId: string | null;
  restaurantId: string;
  restaurantName: string;
  dataSource: 'SWIGGY_MCP' | 'DEMO';
  status: RoomStatus;
  feeSplitMode: FeeSplitMode;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  platformFeePaise: number;
  taxTotalPaise: number;
  discountTotalPaise: number;
  appliedCouponCode: string | null;
  createdAt: string;
  lockedAt: string | null;
  expiresAt: string;
  participants: ParticipantDTO[];
  items: CartItemDTO[];
}

export interface ParticipantItemAllocation {
  itemId: string;
  itemName: string;
  isShared: boolean;
  sharePaise: number;
  shareFractionLabel: string;
}

export interface ParticipantBillDTO {
  participantId: string; // User.id
  name: string;
  upiId: string | null;
  itemsSubtotalPaise: number;
  taxPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  platformFeePaise: number;
  discountPaise: number;
  totalPaise: number;
  itemAllocations: ParticipantItemAllocation[];
}

export interface BillBreakdownDTO {
  subtotalPaise: number;
  taxTotalPaise: number;
  deliveryFeePaise: number;
  packagingFeePaise: number;
  platformFeePaise: number;
  discountTotalPaise: number;
  grandTotalPaise: number;
  feeSplitMode: FeeSplitMode;
  participants: ParticipantBillDTO[];
}

export interface BillSnapshotDTO {
  id: string;
  roomId: string;
  version: number;
  subtotalPaise: number;
  grandTotalPaise: number;
  breakdown: BillBreakdownDTO;
  createdAt: string;
}

export interface SettlementDTO {
  id: string;
  roomId: string;
  payerId: string;
  payerName: string;
  payeeId: string;
  payeeName: string;
  payeeUpiId: string | null;
  amountPaise: number;
  status: SettlementStatus;
  upiRef: string | null;
  upiLink: string | null;
  claimedAt: string | null;
  confirmedAt: string | null;
}

// Socket.IO Event Contracts
export interface ServerToClientEvents {
  'room:sync': (payload: { room: RoomDTO; onlineUserIds: string[] }) => void;
  'participant:joined': (payload: { participant: ParticipantDTO; onlineUserIds: string[] }) => void;
  'participant:left': (payload: { userId: string; onlineUserIds: string[] }) => void;
  'participant:presence': (payload: { onlineUserIds: string[] }) => void;
  'cart:updated': (payload: { items: CartItemDTO[]; room: RoomDTO }) => void;
  'room:locked': (payload: { room: RoomDTO }) => void;
  'room:unlocked': (payload: { room: RoomDTO }) => void;
  'room:cancelled': (payload: { roomId: string; code: string }) => void;
  'bill:finalized': (payload: {
    room: RoomDTO;
    snapshot: BillSnapshotDTO;
    settlements: SettlementDTO[];
  }) => void;
  'settlement:updated': (payload: { settlement: SettlementDTO }) => void;
  'error:event': (payload: { message: string; code?: string }) => void;
}

export interface ClientToServerEvents {
  'room:join': (
    payload: { roomCode: string },
    ack?: (res: { ok: boolean; error?: string }) => void,
  ) => void;
  'room:leave': (payload: { roomCode: string }) => void;
}
