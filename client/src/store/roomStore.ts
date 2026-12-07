import type { BillSnapshotDTO, RoomDTO, SettlementDTO } from '@splitbite/shared';
import { create } from 'zustand';

interface RoomState {
  room: RoomDTO | null;
  onlineUserIds: string[];
  snapshot: BillSnapshotDTO | null;
  settlements: SettlementDTO[];
  setRoom: (room: RoomDTO) => void;
  setOnlineUserIds: (ids: string[]) => void;
  setFinalizedData: (
    room: RoomDTO,
    snapshot: BillSnapshotDTO,
    settlements: SettlementDTO[],
  ) => void;
  updateSettlement: (settlement: SettlementDTO) => void;
  setSettlements: (settlements: SettlementDTO[]) => void;
  reset: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  room: null,
  onlineUserIds: [],
  snapshot: null,
  settlements: [],
  setRoom: (room) => set({ room }),
  setOnlineUserIds: (onlineUserIds) => set({ onlineUserIds }),
  setFinalizedData: (room, snapshot, settlements) =>
    set({ room, snapshot, settlements }),
  updateSettlement: (settlement) =>
    set((state) => ({
      settlements: state.settlements.map((s) =>
        s.id === settlement.id ? settlement : s,
      ),
    })),
  setSettlements: (settlements) => set({ settlements }),
  reset: () =>
    set({ room: null, onlineUserIds: [], snapshot: null, settlements: [] }),
}));
