import type { RoomStatus, SettlementStatus } from '@splitbite/shared';

const ROOM_STYLES: Record<RoomStatus, string> = {
  OPEN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LOCKED: 'bg-amber-50 text-amber-700 border-amber-200',
  ORDERED: 'bg-blue-50 text-blue-700 border-blue-200',
  SETTLED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  CANCELLED: 'bg-stone-100 text-stone-600 border-stone-200',
};

const SETTLEMENT_STYLES: Record<SettlementStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  CLAIMED_PAID: 'bg-blue-50 text-blue-700 border-blue-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DISPUTED: 'bg-red-50 text-red-700 border-red-200',
};

const SETTLEMENT_LABELS: Record<SettlementStatus, string> = {
  PENDING: 'Pending',
  CLAIMED_PAID: 'Claimed Paid',
  CONFIRMED: 'Confirmed',
  DISPUTED: 'Disputed',
};

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ROOM_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function SettlementStatusBadge({ status }: { status: SettlementStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${SETTLEMENT_STYLES[status]}`}
    >
      {SETTLEMENT_LABELS[status]}
    </span>
  );
}
